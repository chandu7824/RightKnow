import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config();

let db;
let client;

export const connectDB = async () => {
  try {
    client = new MongoClient(process.env.MONGO_URI);
    await client.connect();
    db = client.db('rightknow');
    console.log('MongoDB connected successfully');

    // Core indexes
    await db.collection('legalAids').createIndex({ location: '2dsphere' });
    await db.collection('legalAids').createIndex({ pincode: 1 });
    await db.collection('legalAids').createIndex({ status: 1 });
    await db.collection('legalAids').createIndex({ specialisations: 1 });
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ role: 1 });
    await db.collection('cases').createIndex({ userId: 1, createdAt: -1 });

    // Seed admin if not exists
    const adminExists = await db.collection('users').findOne({ role: 'admin' });
    if (!adminExists) {
      const bcrypt = (await import('bcryptjs')).default;
      const hashed = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@12345', 12);
      await db.collection('users').insertOne({
        name: 'RightKnow Admin',
        email: (process.env.ADMIN_EMAIL || 'admin@rightknow.in').toLowerCase(),
        password: hashed,
        role: 'admin',
        emailVerified: true,
        createdAt: new Date(),
      });
      console.log('Admin user seeded.');
    }

    return db;
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  }
};

export const getDB = () => {
  if (!db) throw new Error('DB not initialised. Call connectDB first.');
  return db;
};

export const closeDB = async () => {
  if (client) await client.close();
};
