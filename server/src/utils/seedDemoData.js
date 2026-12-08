import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { ItemReport } from '../models/ItemReport.js';
import { User } from '../models/User.js';
import { runReportOrchestration } from '../agents/orchestrator.js';

async function seed() {
  const connected = await connectDatabase();
  if (!connected) {
    console.error('Could not connect to MongoDB. Check MONGODB_URI.');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash('DemoPass123!', 10);

  const demoUsers = [
    {
      name: 'Alex Rivera',
      email: 'student@campus.edu',
      role: 'student',
      studentIdentifier: 'STU-2026-101',
    },
    {
      name: 'Priya Nair',
      email: 'finder@campus.edu',
      role: 'student',
      studentIdentifier: 'STU-2026-204',
    },
    {
      name: 'Marcus Cole',
      email: 'staff@campus.edu',
      role: 'staff',
    },
    {
      name: 'Elena Vance',
      email: 'admin@campus.edu',
      role: 'admin',
    },
  ];

  const createdUsers = {};
  for (const u of demoUsers) {
    const doc = await User.findOneAndUpdate(
      { email: u.email },
      { $setOnInsert: { ...u, passwordHash } },
      { upsert: true, new: true }
    );
    createdUsers[u.email] = doc;
  }

  const existingCount = await ItemReport.countDocuments({});
  if (existingCount === 0) {
    const now = new Date();
    const lostBottle = await ItemReport.create({
      reporterId: createdUsers['student@campus.edu']._id,
      reportType: 'lost',
      itemName: 'Black Samsung Water Bottle',
      category: 'Bottles and Containers',
      description: 'Matte black insulated bottle left near Central Library study tables',
      colour: 'Black',
      brand: 'Samsung',
      location: { zone: 'Central Library', details: '2nd floor study tables', coordinates: { lat: 12.9718, lng: 77.5946 } },
      eventDate: new Date(now.getTime() - 3600 * 1000 * 4),
      privateCharacteristics: 'Small silver star sticker on underside and initials AR',
    });
    await runReportOrchestration(lostBottle);

    const foundBottle = await ItemReport.create({
      reporterId: createdUsers['finder@campus.edu']._id,
      reportType: 'found',
      itemName: 'Black Samsung Bottle',
      category: 'Bottles and Containers',
      description: 'Insulated black flask found near the Central Library lobby',
      colour: 'Black',
      brand: 'Samsung',
      location: { zone: 'Central Library', details: 'Lobby reading desk', coordinates: { lat: 12.9718, lng: 77.5946 } },
      eventDate: now,
      privateCharacteristics: 'Silver star sticker on base and initials AR',
    });
    await runReportOrchestration(foundBottle);
  }

  console.log('Seed complete! Demo accounts (password: DemoPass123!):');
  console.log(' - student@campus.edu (student)');
  console.log(' - finder@campus.edu  (student)');
  console.log(' - staff@campus.edu   (staff)');
  console.log(' - admin@campus.edu   (admin)');

  await disconnectDatabase();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
