import { BoardRole, PrismaClient, TaskPriority } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Starting database seed...');

    // Clean existing data
    await prisma.activityLog.deleteMany();
    await prisma.taskAssignment.deleteMany();
    await prisma.task.deleteMany();
    await prisma.list.deleteMany();
    await prisma.boardMember.deleteMany();
    await prisma.board.deleteMany();
    await prisma.user.deleteMany();

    // Create demo users
    const passwordHash = await bcrypt.hash('Password123!', 10);

    const alice = await prisma.user.create({
        data: {
            email: 'alice@example.com',
            passwordHash,
            username: 'alice',
            avatarUrl: null,
        },
    });

    const bob = await prisma.user.create({
        data: {
            email: 'bob@example.com',
            passwordHash,
            username: 'bob',
            avatarUrl: null,
        },
    });

    const charlie = await prisma.user.create({
        data: {
            email: 'charlie@example.com',
            passwordHash,
            username: 'charlie',
            avatarUrl: null,
        },
    });

    console.log('✅ Created users: alice, bob, charlie');

    // Create a demo board
    const board = await prisma.board.create({
        data: {
            title: 'Product Development',
            description: 'Main product development board for Q1 2026',
            ownerId: alice.id,
        },
    });

    // Add members
    await prisma.boardMember.createMany({
        data: [
            { boardId: board.id, userId: alice.id, role: BoardRole.OWNER },
            { boardId: board.id, userId: bob.id, role: BoardRole.ADMIN },
            { boardId: board.id, userId: charlie.id, role: BoardRole.MEMBER },
        ],
    });

    console.log('✅ Created board with members');

    // Create lists
    const todoList = await prisma.list.create({
        data: { boardId: board.id, title: 'To Do', position: 0 },
    });

    const inProgressList = await prisma.list.create({
        data: { boardId: board.id, title: 'In Progress', position: 1 },
    });

    const reviewList = await prisma.list.create({
        data: { boardId: board.id, title: 'Review', position: 2 },
    });

    const doneList = await prisma.list.create({
        data: { boardId: board.id, title: 'Done', position: 3 },
    });

    console.log('✅ Created lists: To Do, In Progress, Review, Done');

    // Create tasks
    const task1 = await prisma.task.create({
        data: {
            listId: todoList.id,
            title: 'Design landing page',
            description: 'Create the initial wireframes and mockups for the landing page',
            position: 0,
            priority: TaskPriority.HIGH,
            dueDate: new Date('2026-03-01'),
            createdBy: alice.id,
        },
    });

    const task2 = await prisma.task.create({
        data: {
            listId: todoList.id,
            title: 'Set up CI/CD pipeline',
            description: 'Configure GitHub Actions for automated testing and deployment',
            position: 1,
            priority: TaskPriority.MEDIUM,
            createdBy: alice.id,
        },
    });

    const task3 = await prisma.task.create({
        data: {
            listId: inProgressList.id,
            title: 'Implement user authentication',
            description: 'Build login, registration, and JWT token management',
            position: 0,
            priority: TaskPriority.HIGH,
            dueDate: new Date('2026-02-20'),
            createdBy: bob.id,
        },
    });

    const task4 = await prisma.task.create({
        data: {
            listId: reviewList.id,
            title: 'Database schema design',
            description: 'Review and finalize the PostgreSQL schema',
            position: 0,
            priority: TaskPriority.HIGH,
            createdBy: alice.id,
        },
    });

    const task5 = await prisma.task.create({
        data: {
            listId: doneList.id,
            title: 'Project initialization',
            description: 'Set up the project repository and initial structure',
            position: 0,
            priority: TaskPriority.LOW,
            createdBy: alice.id,
        },
    });

    // Assign tasks
    await prisma.taskAssignment.createMany({
        data: [
            { taskId: task1.id, userId: charlie.id },
            { taskId: task3.id, userId: bob.id },
            { taskId: task4.id, userId: alice.id },
            { taskId: task4.id, userId: bob.id },
        ],
    });

    console.log('✅ Created tasks with assignments');

    // Create activity logs
    await prisma.activityLog.createMany({
        data: [
            {
                boardId: board.id,
                userId: alice.id,
                entityType: 'BOARD',
                entityId: board.id,
                action: 'CREATED',
                metadata: { title: board.title },
            },
            {
                boardId: board.id,
                userId: alice.id,
                entityType: 'LIST',
                entityId: todoList.id,
                action: 'CREATED',
                metadata: { title: 'To Do' },
            },
            {
                boardId: board.id,
                userId: alice.id,
                entityType: 'TASK',
                entityId: task1.id,
                action: 'CREATED',
                metadata: { title: task1.title },
            },
            {
                boardId: board.id,
                userId: bob.id,
                entityType: 'TASK',
                entityId: task3.id,
                action: 'CREATED',
                metadata: { title: task3.title },
            },
        ],
    });

    console.log('✅ Created activity logs');
    console.log('🎉 Seed completed successfully!');
    console.log('\n📋 Demo Credentials:');
    console.log('   Email: alice@example.com | bob@example.com | charlie@example.com');
    console.log('   Password: Password123!');
}

main()
    .catch((e) => {
        console.error('❌ Seed failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
