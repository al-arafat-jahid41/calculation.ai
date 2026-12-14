import mongoose from 'mongoose';

export async function connectDatabase(uri) {
  if (!uri || uri.includes('<') || uri.includes('>')) {
    throw new Error('Set MONGODB_URI to your MongoDB Atlas connection string in server/.env');
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log('MongoDB connected');
}
