const { prisma } = require("../../prismaClient");

jest.mock("../services/MailService", () => ({ sendOtpEmail: jest.fn() }));

beforeEach(async () => {
  // Children, records and refresh tokens cascade from users.
  await prisma.user.deleteMany();
  await prisma.otp.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
