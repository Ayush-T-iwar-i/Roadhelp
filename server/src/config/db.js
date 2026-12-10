import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';
// Some ISPs/routers block Atlas SRV lookups (querySrv ECONNREFUSED), so use public DNS.
dns.setServers(['8.8.8.8', '1.1.1.1']);
export async function connectDb() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri, { maxPoolSize: 20, serverSelectionTimeoutMS: 8000 });
  await Promise.all(Object.values(mongoose.models).map((m) => m.init())); // builds 2dsphere indexes
}
