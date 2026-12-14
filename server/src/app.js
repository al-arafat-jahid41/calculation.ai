import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  authenticate,
  authorize,
  errorHandler,
  asyncHandler,
  validate,
  loginLimiter,
  ApiError,
} from "./middleware.js";
import {
  User,
  Team,
  TeamMember,
  Contribution,
  FineCategory,
  FineRecord,
  FinePayment,
  AuditLog,
} from "./models.js";

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CLIENT_URL?.split(",") || ["http://localhost:5173"],
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  const ok = (res, data, message = "Success") =>
    res.json({ success: true, message, data });

  app.get("/api/v1/health", (req, res) => ok(res, { status: "ok" }));

  app.post(
    "/api/v1/auth/login",
    loginLimiter,
    validate(
      z.object({
        body: z.object({
          email: z.string().email(),
          password: z.string().min(6),
        }),
      }),
    ),
    asyncHandler(async (req, res) => {
      const { email, password } = req.validated.body;
      const user = await User.findOne({ email, isActive: true }).select(
        "+passwordHash",
      );
      if (!user || !(await bcrypt.compare(password, user.passwordHash)))
        throw new ApiError(401, "Invalid email or password");
      const accessToken = jwt.sign(
        { sub: user.id, role: user.role, name: user.name },
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: "15m" },
      );
      const refreshToken = jwt.sign(
        { sub: user.id },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: "7d" },
      );
      user.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
      await user.save();
      res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 604800000,
      });
      ok(res, {
        accessToken,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    }),
  );

  app.post(
    "/api/v1/auth/logout",
    authenticate,
    asyncHandler(async (req, res) => {
      await User.findByIdAndUpdate(req.user.sub, {
        $unset: { refreshTokenHash: 1 },
      });
      res.clearCookie("refreshToken");
      ok(res, null, "Logged out");
    }),
  );

  app.post(
    "/api/v1/auth/refresh",
    asyncHandler(async (req, res) => {
      const token = req.cookies.refreshToken;
      if (!token) throw new ApiError(401, "Refresh session expired");
      const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
      const user = await User.findById(payload.sub).select("+refreshTokenHash");
      if (
        !user ||
        !user.refreshTokenHash ||
        !(await bcrypt.compare(token, user.refreshTokenHash))
      )
        throw new ApiError(401, "Refresh session expired");
      const accessToken = jwt.sign(
        { sub: user.id, role: user.role, name: user.name },
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: "15m" },
      );
      ok(res, {
        accessToken,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    }),
  );

  app.use(authenticate);

  app.get(
    "/api/v1/users",
    authorize("ADMIN"),
    asyncHandler(async (req, res) => {
      const role = req.query.role;
      const filter = { isActive: true };
      if (role) filter.role = role;
      ok(res, await User.find(filter).select("name email role").sort("name"));
    }),
  );

  app.get(
    "/api/v1/dashboard",
    authorize("ADMIN"),
    asyncHandler(async (req, res) => {
      const now = new Date();
      const month = now.getMonth() + 1;
      const year = now.getFullYear();
      const [contributions, fines, members, teams, thisMonth] =
        await Promise.all([
          Contribution.aggregate([
            { $match: { isDeleted: false } },
            { $group: { _id: null, total: { $sum: "$amountPoisha" } } },
          ]),
          FineRecord.aggregate([
            { $match: { isDeleted: false } },
            {
              $group: {
                _id: null,
                total: { $sum: "$amountPoisha" },
                paid: { $sum: "$paidPoisha" },
              },
            },
          ]),
          TeamMember.countDocuments({ isActive: true }),
          Team.countDocuments({ isActive: true }),
          Contribution.aggregate([
            { $match: { isDeleted: false, month, year } },
            { $group: { _id: null, total: { $sum: "$amountPoisha" } } },
          ]),
        ]);
      ok(res, {
        totalContributions: contributions[0]?.total || 0,
        thisMonth: thisMonth[0]?.total || 0,
        fineTotal: fines[0]?.total || 0,
        fineCollected: fines[0]?.paid || 0,
        fineOutstanding: (fines[0]?.total || 0) - (fines[0]?.paid || 0),
        members,
        teams,
      });
    }),
  );

  app.get(
    "/api/v1/teams",
    authorize("ADMIN"),
    asyncHandler(async (req, res) =>
      ok(res, await Team.find({ isActive: true }).sort("name")),
    ),
  );
  app.post(
    "/api/v1/teams",
    authorize("ADMIN"),
    validate(
      z.object({
        body: z.object({
          name: z.string().min(2),
          code: z.string().min(2),
          description: z.string().optional(),
        }),
      }),
    ),
    asyncHandler(async (req, res) => {
      const team = await Team.create(req.validated.body);
      await AuditLog.create({
        actor: req.user.sub,
        action: "CREATE_TEAM",
        entity: "Team",
        entityId: team.id,
      });
      ok(res, team, "Team created");
    }),
  );

  app.get(
    "/api/v1/members",
    authorize("ADMIN"),
    asyncHandler(async (req, res) =>
      ok(
        res,
        await TeamMember.find({ isActive: true })
          .populate("team", "name code")
          .populate("fineMember", "name email role")
          .sort("name"),
      ),
    ),
  );
  app.post(
    "/api/v1/members",
    authorize("ADMIN"),
    validate(
      z.object({
        body: z.object({
          name: z.string().trim().min(2),
          team: z.string().regex(/^[0-9a-f]{24}$/i),
          phone: z.string().trim().optional(),
          fineMember: z
            .union([z.string().regex(/^[0-9a-f]{24}$/i), z.literal("")])
            .optional(),
        }),
      }),
    ),
    asyncHandler(async (req, res) => {
      const {
        name,
        team: teamId,
        phone,
        fineMember: fineMemberId,
      } = req.validated.body;
      const session = await TeamMember.startSession();
      let member;
      try {
        await session.withTransaction(async () => {
          const team = await Team.findOne({
            _id: teamId,
            isActive: true,
          }).session(session);
          if (!team) throw new ApiError(400, "Selected team is not active");
          let fineMember;
          if (fineMemberId) {
            fineMember = await User.findOne({
              _id: fineMemberId,
              role: "MEMBER",
              isActive: true,
            }).session(session);
            if (!fineMember)
              throw new ApiError(400, "Selected fine member is not active");
            const alreadyLinked = await TeamMember.exists({
              fineMember: fineMemberId,
            }).session(session);
            if (alreadyLinked)
              throw new ApiError(
                409,
                "This fine member is already linked to a team member",
              );
          }
          [member] = await TeamMember.create(
            [
              {
                name,
                team: team._id,
                phone: phone || "",
                fineMember: fineMember?._id,
              },
            ],
            { session },
          );
          if (fineMember)
            await User.updateOne(
              { _id: fineMember._id },
              { $set: { name } },
              { session },
            );
          await AuditLog.create(
            [
              {
                actor: req.user.sub,
                action: "CREATE_TEAM_MEMBER",
                entity: "TeamMember",
                entityId: member.id,
                changes: {
                  name,
                  team: team.id,
                  phone: phone || "",
                  fineMember: fineMember?.id || null,
                },
              },
            ],
            { session },
          );
        });
      } finally {
        await session.endSession();
      }
      ok(
        res,
        await member.populate([
          { path: "team", select: "name code" },
          { path: "fineMember", select: "name email role" },
        ]),
        "Member added",
      );
    }),
  );
  app.put(
    "/api/v1/members/:id",
    authorize("ADMIN"),
    validate(
      z.object({
        params: z.object({ id: z.string().regex(/^[0-9a-f]{24}$/i) }),
        body: z.object({
          name: z.string().trim().min(2),
          team: z.string().regex(/^[0-9a-f]{24}$/i),
          phone: z.string().trim().optional(),
          fineMember: z
            .union([z.string().regex(/^[0-9a-f]{24}$/i), z.literal("")])
            .optional(),
        }),
      }),
    ),
    asyncHandler(async (req, res) => {
      const { id } = req.validated.params;
      const {
        name,
        team: teamId,
        phone,
        fineMember: fineMemberId,
      } = req.validated.body;
      const session = await TeamMember.startSession();
      let member;
      try {
        await session.withTransaction(async () => {
          member = await TeamMember.findOne({
            _id: id,
            isActive: true,
          }).session(session);
          if (!member) throw new ApiError(404, "Active team member not found");
          const team = await Team.findOne({
            _id: teamId,
            isActive: true,
          }).session(session);
          if (!team) throw new ApiError(400, "Selected team is not active");
          let fineMember;
          if (fineMemberId) {
            fineMember = await User.findOne({
              _id: fineMemberId,
              role: "MEMBER",
              isActive: true,
            }).session(session);
            if (!fineMember)
              throw new ApiError(400, "Selected fine member is not active");
            const alreadyLinked = await TeamMember.exists({
              fineMember: fineMemberId,
              _id: { $ne: id },
            }).session(session);
            if (alreadyLinked)
              throw new ApiError(
                409,
                "This fine member is already linked to another team member",
              );
          }

          const before = {
            name: member.name,
            team: member.team.toString(),
            phone: member.phone || "",
            fineMember: member.fineMember?.toString() || "",
          };
          member.name = name;
          member.team = team._id;
          member.phone = phone || "";
          member.fineMember = fineMember?._id;
          await member.save({ session });
          if (fineMember)
            await User.updateOne(
              { _id: fineMember._id },
              { $set: { name } },
              { session },
            );
          await AuditLog.create(
            [
              {
                actor: req.user.sub,
                action: "UPDATE_TEAM_MEMBER",
                entity: "TeamMember",
                entityId: member.id,
                changes: {
                  before,
                  after: {
                    name,
                    team: team.id,
                    phone: phone || "",
                    fineMember: fineMember?.id || "",
                  },
                },
              },
            ],
            { session },
          );
        });
      } finally {
        await session.endSession();
      }
      ok(
        res,
        await member.populate([
          { path: "team", select: "name code" },
          { path: "fineMember", select: "name email role" },
        ]),
        "Member updated",
      );
    }),
  );

  app.get(
    "/api/v1/contributions",
    authorize("ADMIN"),
    asyncHandler(async (req, res) => {
      const filter = { isDeleted: false };
      if (req.query.month) filter.month = Number(req.query.month);
      if (req.query.year) filter.year = Number(req.query.year);
      if (req.query.team) filter.team = req.query.team;
      if (req.query.member) filter.member = req.query.member;
      ok(
        res,
        await Contribution.find(filter)
          .populate("member team")
          .sort({ year: -1, month: -1, createdAt: -1 }),
      );
    }),
  );
  app.post(
    "/api/v1/contributions",
    authorize("ADMIN"),
    validate(
      z.object({
        body: z.object({
          member: z.string(),
          team: z.string(),
          amount: z.number().positive(),
          month: z.number().int().min(1).max(12),
          year: z.number().int().min(2020),
          note: z.string().optional(),
        }),
      }),
    ),
    asyncHandler(async (req, res) => {
      const b = req.validated.body;
      const record = await Contribution.create({
        member: b.member,
        team: b.team,
        amountPoisha: Math.round(b.amount * 100),
        month: b.month,
        year: b.year,
        note: b.note,
        createdBy: req.user.sub,
      });
      await AuditLog.create({
        actor: req.user.sub,
        action: "CREATE_CONTRIBUTION",
        entity: "Contribution",
        entityId: record.id,
        changes: b,
      });
      ok(res, await record.populate("member team"), "Contribution recorded");
    }),
  );

  app.get(
    "/api/v1/categories",
    authorize("ADMIN"),
    asyncHandler(async (req, res) =>
      ok(res, await FineCategory.find({ isActive: true }).sort("name")),
    ),
  );
  app.get(
    "/api/v1/fines",
    authorize("ADMIN"),
    asyncHandler(async (req, res) => {
      const filter = { isDeleted: false };
      if (req.query.admin) filter.responsibleAdmin = req.query.admin;
      if (req.query.member) filter.member = req.query.member;
      if (req.query.category) filter.category = req.query.category;
      if (req.query.month) filter.month = Number(req.query.month);
      if (req.query.year) filter.year = Number(req.query.year);
      ok(
        res,
        await FineRecord.find(filter)
          .populate("member responsibleAdmin category")
          .sort({ year: -1, month: -1, updatedAt: -1 }),
      );
    }),
  );
  app.post(
    "/api/v1/fines",
    authorize("ADMIN"),
    validate(
      z.object({
        body: z.object({
          member: z.string(),
          responsibleAdmin: z.string(),
          category: z.string(),
          amount: z.number().positive(),
          week: z.string().min(1),
          month: z.number().int().min(1).max(12),
          year: z.number().int(),
          notes: z.string().optional(),
        }),
      }),
    ),
    asyncHandler(async (req, res) => {
      const b = req.validated.body;
      const fine = await FineRecord.create({
        ...b,
        amountPoisha: Math.round(b.amount * 100),
        paidPoisha: 0,
      });
      await AuditLog.create({
        actor: req.user.sub,
        action: "CREATE_FINE",
        entity: "FineRecord",
        entityId: fine.id,
        changes: b,
      });
      ok(
        res,
        await fine.populate("member responsibleAdmin category"),
        "Fine recorded",
      );
    }),
  );
  app.post(
    "/api/v1/fines/:id/payments",
    authorize("ADMIN"),
    validate(
      z.object({
        params: z.object({ id: z.string() }),
        body: z.object({
          amount: z.number().positive(),
          paymentDate: z.string().optional(),
          note: z.string().optional(),
        }),
      }),
    ),
    asyncHandler(async (req, res) => {
      const fine = await FineRecord.findOne({
        _id: req.validated.params.id,
        isDeleted: false,
      });
      if (!fine) throw new ApiError(404, "Fine record not found");
      const amountPoisha = Math.round(req.validated.body.amount * 100);
      if (amountPoisha > fine.amountPoisha - fine.paidPoisha)
        throw new ApiError(400, "Payment exceeds the remaining balance");
      const session = await FineRecord.startSession();
      try {
        await session.withTransaction(async () => {
          await FinePayment.create(
            [
              {
                fine: fine.id,
                amountPoisha,
                paymentDate: req.validated.body.paymentDate || new Date(),
                recordedBy: req.user.sub,
                note: req.validated.body.note,
              },
            ],
            { session },
          );
          fine.paidPoisha += amountPoisha;
          await fine.save({ session });
          await AuditLog.create(
            [
              {
                actor: req.user.sub,
                action: "RECORD_FINE_PAYMENT",
                entity: "FineRecord",
                entityId: fine.id,
                changes: { amountPoisha },
              },
            ],
            { session },
          );
        });
      } finally {
        await session.endSession();
      }
      ok(
        res,
        await fine.populate("member responsibleAdmin category"),
        "Payment recorded",
      );
    }),
  );
  app.get(
    "/api/v1/fines/:id/payments",
    authorize("ADMIN"),
    asyncHandler(async (req, res) =>
      ok(
        res,
        await FinePayment.find({ fine: req.params.id })
          .populate("recordedBy", "name")
          .sort({ paymentDate: -1 }),
      ),
    ),
  );

  app.get(
    "/api/v1/reports/summary",
    authorize("ADMIN"),
    asyncHandler(async (req, res) => {
      const [fineSummary, contributionSummary] = await Promise.all([
        FineRecord.aggregate([
          { $match: { isDeleted: false } },
          {
            $group: {
              _id: { year: "$year", month: "$month" },
              amount: { $sum: "$amountPoisha" },
              paid: { $sum: "$paidPoisha" },
            },
          },
          { $sort: { "_id.year": 1, "_id.month": 1 } },
        ]),
        Contribution.aggregate([
          { $match: { isDeleted: false } },
          {
            $group: {
              _id: { year: "$year", month: "$month" },
              amount: { $sum: "$amountPoisha" },
            },
          },
          { $sort: { "_id.year": 1, "_id.month": 1 } },
        ]),
      ]);
      ok(res, { fineSummary, contributionSummary });
    }),
  );

  app.use(errorHandler);
  return app;
}
