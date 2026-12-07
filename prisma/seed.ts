import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'change-me';

  let admin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!admin) {
    const hashed = await bcrypt.hash(adminPassword, 10);
    admin = await prisma.user.create({
      data: {
        email: adminEmail,
        name: 'Admin',
        password: hashed,
        isAdmin: true,
        emailVerified: true,
      },
    });
    console.log('Created admin user:', admin.email);
  } else {
    console.log('Admin already exists:', admin.email);
  }

  const subjects = ['Math', 'English', 'Science', 'History', 'Art'];
  for (const name of subjects) {
    const exists = await prisma.subject.findUnique({ where: { name } });
    if (!exists) {
      await prisma.subject.create({ data: { name } });
      console.log('Created subject:', name);
    }
  }

  // Demo user
  let demoUser = await prisma.user.findUnique({ where: { email: 'demo@example.com' } });
  if (!demoUser) {
    const hashedDemo = await bcrypt.hash('demo1234', 10);
    demoUser = await prisma.user.create({
      data: {
        email: 'demo@example.com',
        name: 'デモ 太郎',
        password: hashedDemo,
        isAdmin: false,
        emailVerified: true,
        studentNumber: 99,
      },
    });
    console.log('Created demo user:', demoUser.email);
  } else {
    console.log('Demo user already exists:', demoUser.email);
  }

  const demoUserId = demoUser.id;

  // Lessons
  const timetable: { dayOfWeek: string; subjects: string[] }[] = [
    { dayOfWeek: '月', subjects: ['Math', 'English', 'Science', 'History', 'Art', 'Math'] },
    { dayOfWeek: '火', subjects: ['English', 'Math', 'History', 'Science', 'Art', 'English'] },
    { dayOfWeek: '水', subjects: ['Science', 'Art', 'Math', 'English', 'History', 'Science'] },
    { dayOfWeek: '木', subjects: ['History', 'Science', 'English', 'Art', 'Math', 'History'] },
    { dayOfWeek: '金', subjects: ['Art', 'History', 'Science', 'Math', 'English', 'Art'] },
  ];

  for (const { dayOfWeek, subjects: daySubjects } of timetable) {
    for (let i = 0; i < daySubjects.length; i++) {
      const period = i + 1;
      const subject = daySubjects[i];
      const existing = await prisma.lesson.findFirst({
        where: { userId: demoUserId, dayOfWeek, period },
      });
      if (!existing) {
        await prisma.lesson.create({
          data: { userId: demoUserId, dayOfWeek, period, subject },
        });
        console.log(`Created lesson: ${dayOfWeek} period ${period} - ${subject}`);
      } else {
        console.log(`Lesson already exists: ${dayOfWeek} period ${period}`);
      }
    }
  }

  // Tasks
  const tasksData = [
    { subject: 'Math', title: '教科書p.42〜45の練習問題を解く', dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), isCompleted: false },
    { subject: 'English', title: 'Lesson3の単語テスト対策プリントを仕上げる', dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), isCompleted: false },
    { subject: 'Science', title: '植物の光合成レポートを提出する', dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), isCompleted: false },
    { subject: 'History', title: '江戸時代の年表をまとめる', dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), isCompleted: false },
    { subject: 'Art', title: '風景スケッチの下書きを完成させる', dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), isCompleted: false },
    { subject: 'Math', title: '小テスト（方程式）の復習プリント', dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), isCompleted: true },
    { subject: 'English', title: '教科書Lesson2の音読練習（録音提出）', dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), isCompleted: true },
  ];

  for (const task of tasksData) {
    const existing = await prisma.task.findFirst({
      where: { userId: demoUserId, title: task.title },
    });
    if (!existing) {
      await prisma.task.create({
        data: {
          userId: demoUserId,
          subject: task.subject,
          title: task.title,
          dueDate: task.dueDate,
          isCompleted: task.isCompleted,
        },
      });
      console.log('Created task:', task.title);
    } else {
      console.log('Task already exists:', task.title);
    }
  }

  // Announcements
  const announcementsData = [
    {
      title: '明日の体育は体操服を忘れずに',
      body: '明日（水曜日）の2限・体育の授業では体操服が必要です。忘れた場合は見学になりますので注意してください。',
      announcementType: 'announcement',
    },
    {
      title: '期末テストの時間割を発表しました',
      body: '来月の期末テストの時間割を掲示板に貼り出しました。各自確認してください。試験範囲も同時に配布します。',
      announcementType: 'announcement',
    },
    {
      title: '図書室の利用について',
      body: '放課後の図書室利用時間が変更になりました。今週より17:00までとなります。ご注意ください。',
      announcementType: 'announcement',
    },
    {
      title: '修学旅行の持ち物リスト配布',
      body: '来週の修学旅行に向けて、持ち物リストを本日配布しました。保護者の方にもご確認いただきますようお願いいたします。',
      announcementType: 'announcement',
    },
    {
      title: '健康診断のお知らせ',
      body: '今月末に全学年対象の健康診断を実施します。当日は動きやすい服装で来てください。詳細は学年ごとに別途お知らせします。',
      announcementType: 'announcement',
    },
  ];

  for (const ann of announcementsData) {
    let announcement = await prisma.announcement.findFirst({ where: { title: ann.title } });
    if (!announcement) {
      announcement = await prisma.announcement.create({
        data: {
          title: ann.title,
          body: ann.body,
          announcementType: ann.announcementType,
        },
      });
      console.log('Created announcement:', ann.title);
    } else {
      console.log('Announcement already exists:', ann.title);
    }

    await prisma.announcementRecipient.createMany({
      data: [{ userId: demoUserId, announcementId: announcement.id }],
      skipDuplicates: true,
    });
    console.log('Ensured AnnouncementRecipient for:', ann.title);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
