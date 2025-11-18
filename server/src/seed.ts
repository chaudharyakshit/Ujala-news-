import mongoose from 'mongoose';
import 'dotenv/config';
import { AuthorModel } from './models/Author';
import { CategoryModel } from './models/Category';
import { TagModel } from './models/Tag';
import { ArticleModel } from './models/Article';
import User from './models/User';
import bcrypt from 'bcryptjs';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/ujwala_news';

async function run() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  // Clear collections (idempotent seed)
  await Promise.all([
    ArticleModel.deleteMany({}),
    AuthorModel.deleteMany({}),
    CategoryModel.deleteMany({}),
    TagModel.deleteMany({}),
  ]);

  // Create demo admin user for testing
  const demoEmail = 'demo1@example.com';
  const demoPass = 'pass123';
  const hash = await bcrypt.hash(demoPass, 10);
  await User.deleteMany({ email: demoEmail });
  await User.create({
    name: 'Demo Admin',
    email: demoEmail,
    passwordHash: hash,
    role: 'admin',
    isVerified: true,
  } as any);
  console.log('Demo admin created -> email:', demoEmail, 'password:', demoPass);

  const [world, india, business] = await CategoryModel.create([
    { name: 'World', slug: 'world' },
    { name: 'India', slug: 'india' },
    { name: 'Business', slug: 'business' },
  ]);

  const [analysis, climate, economy] = await TagModel.create([
    { name: 'Analysis', slug: 'analysis' },
    { name: 'Climate', slug: 'climate' },
    { name: 'Economy', slug: 'economy' },
  ]);

  const staff = await AuthorModel.create({
    name: 'Ujwala Staff',
    slug: 'ujwala-staff',
    bio: 'Ujwala News editorial team.',
  });

  const now = new Date();

  await ArticleModel.create([
    {
      title: 'Breaking: World Update',
      slug: 'breaking-world-update',
      summary: 'Key developments from around the globe today.',
      content: 'Full article body for Breaking: World Update. This is seeded content.',
      author: staff._id,
      category: world._id,
      tags: [analysis._id],
      isFeatured: true,
      publishedAt: now,
      status: 'published',
    },
    {
      title: 'India Economy Outlook 2025',
      slug: 'india-economy-outlook-2025',
      summary: 'Analysts weigh in on growth, inflation, and opportunities.',
      content: 'Detailed analysis of India’s economy in 2025. Seeded content.',
      author: staff._id,
      category: india._id,
      tags: [economy._id],
      isFeatured: true,
      publishedAt: new Date(now.getTime() - 1000 * 60 * 60),
      status: 'published',
    },
    {
      title: 'Climate and Energy Brief',
      slug: 'climate-and-energy-brief',
      summary: 'What you need to know about climate, energy, and policy.',
      content: 'A concise briefing on climate and energy. Seeded content.',
      author: staff._id,
      category: world._id,
      tags: [climate._id],
      isFeatured: false,
      publishedAt: new Date(now.getTime() - 1000 * 60 * 120),
      status: 'published',
    },
  ]);

  console.log('Seed data inserted');
  await mongoose.disconnect();
  console.log('Disconnected');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
