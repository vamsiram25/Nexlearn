import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@nexlearn.com' },
    update: {},
    create: {
      email: 'admin@nexlearn.com',
      password: adminPassword,
      name: 'Admin User',
      role: 'ADMIN',
      bio: 'Platform administrator',
    },
  });
  console.log('✅ Admin created:', admin.email);

  // Create instructors
  const instructorPassword = await bcrypt.hash('instructor123', 12);
  const instructor1 = await prisma.user.upsert({
    where: { email: 'john.instructor@nexlearn.com' },
    update: {},
    create: {
      email: 'john.instructor@nexlearn.com',
      password: instructorPassword,
      name: 'John Smith',
      role: 'INSTRUCTOR',
      bio: 'Full-stack developer with 10+ years experience. Passionate about teaching web development.',
    },
  });

  const instructor2 = await prisma.user.upsert({
    where: { email: 'sarah.instructor@nexlearn.com' },
    update: {},
    create: {
      email: 'sarah.instructor@nexlearn.com',
      password: instructorPassword,
      name: 'Sarah Johnson',
      role: 'INSTRUCTOR',
      bio: 'Data scientist and AI researcher. Expert in Python, Machine Learning, and Deep Learning.',
    },
  });
  console.log('✅ Instructors created');

  // Create students
  const studentPassword = await bcrypt.hash('student123', 12);
  const students = await Promise.all(
    [
      { email: 'alice@student.com', name: 'Alice Chen' },
      { email: 'bob@student.com', name: 'Bob Williams' },
      { email: 'carol@student.com', name: 'Carol Davis' },
      { email: 'dave@student.com', name: 'Dave Brown' },
      { email: 'eve@student.com', name: 'Eve Martinez' },
    ].map((s) =>
      prisma.user.upsert({
        where: { email: s.email },
        update: {},
        create: {
          email: s.email,
          password: studentPassword,
          name: s.name,
          role: 'STUDENT',
        },
      })
    )
  );
  console.log('✅ Students created');

  // Create courses
  const course1 = await prisma.course.create({
    data: {
      title: 'Complete React & TypeScript Masterclass',
      description:
        'Master React and TypeScript from scratch. Build real-world projects including a full e-commerce app, dashboard, and more. Learn hooks, context, Redux, testing, and deployment.',
      price: 49.99,
      status: 'PUBLISHED',
      category: 'Web Development',
      level: 'Intermediate',
      instructorId: instructor1.id,
      modules: {
        create: [
          {
            title: 'Getting Started with React',
            order: 1,
            lessons: {
              create: [
                { title: 'Introduction to React', description: 'What is React and why use it?', type: 'VIDEO', order: 1, duration: 600 },
                { title: 'Setting Up Your Environment', description: 'Install Node.js, VS Code, and create your first React app', type: 'VIDEO', order: 2, duration: 900 },
                { title: 'JSX and Components', description: 'Learn JSX syntax and create your first component', type: 'VIDEO', order: 3, duration: 1200 },
                { title: 'Module 1 Summary', description: 'Key takeaways from this module', type: 'TEXT', order: 4, content: '# Key Takeaways\n- React is a UI library\n- Components are building blocks\n- JSX combines HTML and JavaScript' },
              ],
            },
          },
          {
            title: 'TypeScript Fundamentals',
            order: 2,
            lessons: {
              create: [
                { title: 'Why TypeScript?', description: 'Benefits of TypeScript in React projects', type: 'VIDEO', order: 1, duration: 480 },
                { title: 'Types and Interfaces', description: 'Learn basic and advanced types', type: 'VIDEO', order: 2, duration: 1500 },
                { title: 'Generics', description: 'Understanding and using generics', type: 'VIDEO', order: 3, duration: 1200 },
              ],
            },
          },
          {
            title: 'React Hooks Deep Dive',
            order: 3,
            lessons: {
              create: [
                { title: 'useState and useEffect', description: 'Master the two most common hooks', type: 'VIDEO', order: 1, duration: 1800 },
                { title: 'useContext and useReducer', description: 'State management with built-in hooks', type: 'VIDEO', order: 2, duration: 1500 },
                { title: 'Custom Hooks', description: 'Build reusable custom hooks', type: 'VIDEO', order: 3, duration: 1200 },
              ],
            },
          },
        ],
      },
    },
  });

  const course2 = await prisma.course.create({
    data: {
      title: 'Python for Data Science & Machine Learning',
      description:
        'Complete guide to Python for Data Science. Learn NumPy, Pandas, Matplotlib, Seaborn, Scikit-Learn, and build ML models from scratch.',
      price: 59.99,
      status: 'PUBLISHED',
      category: 'Data Science',
      level: 'Beginner',
      instructorId: instructor2.id,
      modules: {
        create: [
          {
            title: 'Python Basics for Data Science',
            order: 1,
            lessons: {
              create: [
                { title: 'Python Setup & Jupyter Notebooks', type: 'VIDEO', order: 1, duration: 720 },
                { title: 'Data Types and Structures', type: 'VIDEO', order: 2, duration: 1200 },
                { title: 'Functions and Modules', type: 'VIDEO', order: 3, duration: 900 },
              ],
            },
          },
          {
            title: 'NumPy and Pandas',
            order: 2,
            lessons: {
              create: [
                { title: 'NumPy Arrays and Operations', type: 'VIDEO', order: 1, duration: 1500 },
                { title: 'Pandas DataFrames', type: 'VIDEO', order: 2, duration: 1800 },
                { title: 'Data Cleaning and Prep', type: 'VIDEO', order: 3, duration: 1200 },
              ],
            },
          },
        ],
      },
    },
  });

  const course3 = await prisma.course.create({
    data: {
      title: 'Node.js & Express API Development',
      description:
        'Build production-ready REST APIs with Node.js and Express. Authentication, database design, testing, and deployment.',
      price: 39.99,
      status: 'PUBLISHED',
      category: 'Backend Development',
      level: 'Intermediate',
      instructorId: instructor1.id,
      modules: {
        create: [
          {
            title: 'Node.js Fundamentals',
            order: 1,
            lessons: {
              create: [
                { title: 'Introduction to Node.js', type: 'VIDEO', order: 1, duration: 600 },
                { title: 'Express Setup', type: 'VIDEO', order: 2, duration: 900 },
                { title: 'Routing & Middleware', type: 'VIDEO', order: 3, duration: 1200 },
              ],
            },
          },
        ],
      },
    },
  });

  console.log('✅ Courses created');

  // Create quizzes
  const modules = await prisma.module.findMany({
    where: { courseId: course1.id },
    orderBy: { order: 'asc' },
  });

  await prisma.quiz.create({
    data: {
      title: 'React Basics Quiz',
      description: 'Test your understanding of React fundamentals',
      passingScore: 70,
      courseId: course1.id,
      moduleId: modules[0].id,
      questions: {
        create: [
          {
            text: 'What is React?',
            options: ['A database', 'A JavaScript library for building UIs', 'A programming language', 'An operating system'],
            correctOption: 1,
            points: 10,
            explanation: 'React is a JavaScript library developed by Facebook for building user interfaces.',
            order: 1,
          },
          {
            text: 'What is JSX?',
            options: ['A database query language', 'A syntax extension for JavaScript', 'A CSS framework', 'A testing tool'],
            correctOption: 1,
            points: 10,
            explanation: 'JSX is a syntax extension that allows you to write HTML-like code in JavaScript.',
            order: 2,
          },
          {
            text: 'Which hook is used for side effects in React?',
            options: ['useState', 'useEffect', 'useContext', 'useMemo'],
            correctOption: 1,
            points: 10,
            explanation: 'useEffect is the hook designed for handling side effects like API calls, subscriptions, etc.',
            order: 3,
          },
          {
            text: 'What does the virtual DOM do?',
            options: [
              'Replaces the real DOM entirely',
              'Creates a lightweight copy of the DOM for efficient updates',
              'Stores data in the browser',
              'Handles network requests',
            ],
            correctOption: 1,
            points: 10,
            explanation: 'The virtual DOM is a lightweight representation that React uses to determine minimal updates to the real DOM.',
            order: 4,
          },
          {
            text: 'How do you pass data from parent to child component?',
            options: ['Using state', 'Using props', 'Using localStorage', 'Using cookies'],
            correctOption: 1,
            points: 10,
            explanation: 'Props (properties) are the mechanism for passing data from parent to child components.',
            order: 5,
          },
        ],
      },
    },
  });
  console.log('✅ Quizzes created');

  // Create enrollments with some progress
  for (const student of students.slice(0, 3)) {
    await prisma.enrollment.create({
      data: {
        userId: student.id,
        courseId: course1.id,
        progressPct: Math.floor(Math.random() * 80) + 20,
      },
    });
  }

  for (const student of students.slice(1, 4)) {
    await prisma.enrollment.create({
      data: {
        userId: student.id,
        courseId: course2.id,
        progressPct: Math.floor(Math.random() * 60),
      },
    });
  }
  console.log('✅ Enrollments created');

  // Create sample payments
  for (const student of students.slice(0, 3)) {
    await prisma.payment.create({
      data: {
        amount: 49.99,
        currency: 'usd',
        stripePaymentId: `sim_${student.id}_${course1.id}`,
        status: 'COMPLETED',
        instructorShare: 34.99,
        platformShare: 15.0,
        userId: student.id,
        courseId: course1.id,
      },
    });
  }

  for (const student of students.slice(1, 4)) {
    await prisma.payment.create({
      data: {
        amount: 59.99,
        currency: 'usd',
        stripePaymentId: `sim_${student.id}_${course2.id}`,
        status: 'COMPLETED',
        instructorShare: 41.99,
        platformShare: 18.0,
        userId: student.id,
        courseId: course2.id,
      },
    });
  }
  console.log('✅ Payments created');

  // Create live classes
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(14, 0, 0, 0);

  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  nextWeek.setHours(10, 0, 0, 0);

  await prisma.liveClass.create({
    data: {
      title: 'React Q&A Session',
      description: 'Live Q&A session for React course students. Bring your questions!',
      scheduledAt: tomorrow,
      duration: 60,
      roomId: 'room-react-qa',
      courseId: course1.id,
      instructorId: instructor1.id,
    },
  });

  await prisma.liveClass.create({
    data: {
      title: 'Python Data Science Workshop',
      description: 'Hands-on workshop building a complete data analysis project.',
      scheduledAt: nextWeek,
      duration: 90,
      roomId: 'room-python-workshop',
      courseId: course2.id,
      instructorId: instructor2.id,
    },
  });
  console.log('✅ Live classes created');

  console.log('\n🎉 Seeding complete!\n');
  console.log('Test accounts:');
  console.log('  Admin:      admin@nexlearn.com / admin123');
  console.log('  Instructor: john.instructor@nexlearn.com / instructor123');
  console.log('  Instructor: sarah.instructor@nexlearn.com / instructor123');
  console.log('  Student:    alice@student.com / student123');
  console.log('  Student:    bob@student.com / student123');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
