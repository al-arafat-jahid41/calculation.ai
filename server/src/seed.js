import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from './config/database.js';
import { User, Team, TeamMember, FineCategory } from './models.js';

await connectDatabase(process.env.MONGODB_URI);

const { SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = process.env;
if (!SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD || SEED_ADMIN_PASSWORD.length < 12) {
  throw new Error('Set SEED_ADMIN_EMAIL and a SEED_ADMIN_PASSWORD of at least 12 characters in server/.env');
}

const email = SEED_ADMIN_EMAIL.trim().toLowerCase();
let superAdmin = await User.findOne({ email });
if (!superAdmin) {
  superAdmin = await User.create({
    name: SEED_ADMIN_NAME || 'System Super Admin',
    email,
    passwordHash: await bcrypt.hash(SEED_ADMIN_PASSWORD, 12),
    role: 'SUPER_ADMIN'
  });
  console.log(`Created Super Admin account for ${email}`);
} else if (superAdmin.role !== 'SUPER_ADMIN') {
  throw new Error(`Account ${email} exists but is not a Super Admin. No role changes were made.`);
} else {
  console.log(`Super Admin ${email} already exists; existing records were left unchanged.`);
}

const teams = [
  { name: 'Green Team', code: 'GREEN', description: 'Primary contribution team' },
  { name: 'Blue Team', code: 'BLUE', description: 'Secondary contribution team' },
  { name: 'Gold Team', code: 'GOLD', description: 'Community contribution team' }
];
for (const team of teams) {
  await Team.updateOne({ code: team.code }, { $setOnInsert: team }, { upsert: true });
}

const categories = [
  { name: 'Quran Hifz', key: 'QURAN_HIFZ' },
  { name: 'Articles', key: 'ARTICLES' },
  { name: 'Attendance', key: 'ATTENDANCE' }
];
for (const category of categories) {
  await FineCategory.updateOne({ key: category.key }, { $setOnInsert: category }, { upsert: true });
}

const seededTeams = await Team.find({ code: { $in: teams.map(({ code }) => code) } });
for (const team of seededTeams) {
  for (let i = 1; i <= 3; i++) {
    const name = `Member ${team.code}-${i}`;
    await TeamMember.updateOne(
      { team: team._id, name },
      { $setOnInsert: { team: team._id, name } },
      { upsert: true }
    );
  }
}

const staffPasswordHash = await bcrypt.hash(SEED_ADMIN_PASSWORD, 12);
for (let i = 1; i <= 3; i++) {
  const adminEmail = `admin${i}@example.com`;
  await User.updateOne(
    { email: adminEmail },
    { $setOnInsert: { name: `Admin ${i}`, email: adminEmail, passwordHash: staffPasswordHash, role: 'ADMIN' } },
    { upsert: true }
  );
}
for (let i = 1; i <= 6; i++) {
  const memberEmail = `member${i}@example.com`;
  await User.updateOne(
    { email: memberEmail },
    { $setOnInsert: { name: `Fine Member ${i}`, email: memberEmail, passwordHash: staffPasswordHash, role: 'MEMBER' } },
    { upsert: true }
  );
}

console.log('Seed complete. Existing users and financial records were not deleted or overwritten.');
await mongoose.disconnect();
