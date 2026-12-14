import mongoose from "mongoose";

const { Schema } = mongoose;

// ==========================================
// USER MODEL
// ==========================================

// IMPORTANT:
// Replace this placeholder with your original userSchema.
// Preserve all existing authentication and role-related fields.
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["SUPER_ADMIN", "ADMIN", "MEMBER"],
      default: "MEMBER",
    },
    isActive: { type: Boolean, default: true },
    refreshTokenHash: { type: String, select: false },
  },
  { timestamps: true },
);

// ==========================================
// TEAM MODEL
// ==========================================

const teamSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: String,
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

// ==========================================
// TEAM MEMBER MODEL
// ==========================================

const teamMemberSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    team: {
      type: Schema.Types.ObjectId,
      ref: "Team",
      required: true,
    },
    fineMember: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    phone: String,
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

teamMemberSchema.index({ fineMember: 1 }, { unique: true, sparse: true });

// ==========================================
// CONTRIBUTION MODEL
// ==========================================

const contributionSchema = new Schema(
  {
    member: {
      type: Schema.Types.ObjectId,
      ref: "TeamMember",
      default: null,
    },
    team: {
      type: Schema.Types.ObjectId,
      ref: "Team",
      required: true,
    },
    amountPoisha: {
      type: Number,
      required: true,
      min: 1,
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
    },
    note: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

contributionSchema.index(
  { member: 1, team: 1, month: 1, year: 1 },
  {
    unique: true,
    partialFilterExpression: {
      isDeleted: false,
      member: { $type: "objectId" },
    },
  },
);

// ==========================================
// FINE CATEGORY MODEL
// ==========================================

const fineCategorySchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    key: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

// ==========================================
// FINE RECORD MODEL
// ==========================================

const fineRecordSchema = new Schema(
  {
    member: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    responsibleAdmin: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "FineCategory",
      required: true,
    },
    amountPoisha: {
      type: Number,
      required: true,
      min: 1,
    },
    paidPoisha: {
      type: Number,
      default: 0,
      min: 0,
    },
    week: {
      type: String,
      required: true,
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
    },
    notes: String,
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

// ==========================================
// FINE PAYMENT MODEL
// ==========================================

const finePaymentSchema = new Schema(
  {
    fine: {
      type: Schema.Types.ObjectId,
      ref: "FineRecord",
      required: true,
    },
    amountPoisha: {
      type: Number,
      required: true,
      min: 1,
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    recordedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    note: String,
  },
  { timestamps: true },
);

// ==========================================
// AUDIT LOG MODEL
// ==========================================

const auditLogSchema = new Schema(
  {
    actor: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    action: {
      type: String,
      required: true,
    },
    entity: {
      type: String,
      required: true,
    },
    entityId: Schema.Types.ObjectId,
    changes: Schema.Types.Mixed,
  },
  { timestamps: true },
);

// ==========================================
// EXPORT MODELS
// ==========================================

export const User = mongoose.models.User || mongoose.model("User", userSchema);

export const Team = mongoose.models.Team || mongoose.model("Team", teamSchema);

export const TeamMember =
  mongoose.models.TeamMember || mongoose.model("TeamMember", teamMemberSchema);

export const Contribution =
  mongoose.models.Contribution ||
  mongoose.model("Contribution", contributionSchema);

export const FineCategory =
  mongoose.models.FineCategory ||
  mongoose.model("FineCategory", fineCategorySchema);

export const FineRecord =
  mongoose.models.FineRecord || mongoose.model("FineRecord", fineRecordSchema);

export const FinePayment =
  mongoose.models.FinePayment ||
  mongoose.model("FinePayment", finePaymentSchema);

export const AuditLog =
  mongoose.models.AuditLog || mongoose.model("AuditLog", auditLogSchema);
