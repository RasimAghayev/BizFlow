import { db } from './index';
import { users, transactions, appointments } from './schema';
import { hash } from 'bcryptjs';

async function seed() {
  console.log('Seeding database...');

  const passwordHash = await hash('password123', 12);

  // Create demo user
  const [user] = await db
    .insert(users)
    .values({
      email: 'demo@bizflow.com',
      name: 'Demo User',
      passwordHash,
      role: 'owner',
    })
    .onConflictDoNothing()
    .returning();

  if (!user) {
    console.log('Demo user already exists');
    return;
  }

  console.log('Created demo user:', user.id);

  // Create sample transactions
  const sampleTransactions = [
    { type: 'income', category: 'salary', amount: '5000.00', description: 'Monthly salary', date: '2026-01-15' },
    { type: 'income', category: 'freelance', amount: '1200.00', description: 'Website project', date: '2026-01-20' },
    { type: 'income', category: 'investment', amount: '350.00', description: 'Dividend payment', date: '2026-01-25' },
    { type: 'expense', category: 'housing', amount: '1800.00', description: 'Rent', date: '2026-01-01' },
    { type: 'expense', category: 'food', amount: '450.00', description: 'Groceries', date: '2026-01-05' },
    { type: 'expense', category: 'transportation', amount: '120.00', description: 'Gas', date: '2026-01-08' },
    { type: 'expense', category: 'utilities', amount: '200.00', description: 'Electricity', date: '2026-01-10' },
    { type: 'expense', category: 'entertainment', amount: '80.00', description: 'Movie night', date: '2026-01-12' },
  ];

  for (const tx of sampleTransactions) {
    await db.insert(transactions).values({
      ...tx,
      userId: user.id,
    });
  }

  console.log('Created sample transactions');

  // Create sample appointments
  const now = new Date();
  const sampleAppointments = [
    {
      title: 'Team Meeting',
      description: 'Weekly team sync',
      startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 10, 0),
      endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 11, 0),
      allDay: false,
    },
    {
      title: 'Client Call',
      description: 'Project kickoff with Acme Corp',
      startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 14, 0),
      endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 15, 0),
      allDay: false,
    },
    {
      title: 'Doctor Appointment',
      description: 'Annual checkup',
      startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5, 9, 0),
      endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5, 10, 0),
      allDay: false,
    },
  ];

  for (const apt of sampleAppointments) {
    await db.insert(appointments).values({
      ...apt,
      userId: user.id,
    });
  }

  console.log('Created sample appointments');
  console.log('Seeding complete!');
}

seed().catch(console.error);