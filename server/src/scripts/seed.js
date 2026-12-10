import mongoose from 'mongoose';
import { connectDb } from '../config/db.js';
import { ServiceCategory, slugify } from '../models/ServiceCategory.js';

const names = ['Bike Mechanic', 'Car Mechanic', 'Scooter Repair', 'Puncture Repair', 'Tyre Replacement', 'Battery Jump Start',
  'Battery Replacement', 'Vehicle Electrician', 'Engine Repair', 'Towing Service', 'Fuel Assistance', 'General Vehicle Service', 'Emergency Roadside Assistance'];

await connectDb();
for (const [i, name] of names.entries()) {
  await ServiceCategory.updateOne({ slug: slugify(name) }, { $setOnInsert: { name, slug: slugify(name), order: i + 1 } }, { upsert: true });
}
console.log(`Seeded ${names.length} categories`);
await mongoose.disconnect();