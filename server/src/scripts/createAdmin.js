import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { connectDb } from '../config/db.js';
import { User } from '../models/User.js';

const [email, password, name = 'Admin', role = 'admin'] = process.argv.slice(2);
if (!email || !password || password.length < 8 || !['admin', 'super_admin'].includes(role)) {
  console.error('Usage: npm run create-admin -- email password [name] [admin|super_admin]');
  process.exit(1);
}
await connectDb();
await User.updateOne({ email: email.toLowerCase() },
  { $set: { name, role, status: 'active', emailVerified: true, passwordHash: await bcrypt.hash(password, 12) } }, { upsert: true });
console.log(`${role} ready: ${email}`);
await mongoose.disconnect();