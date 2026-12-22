import { PrismaClient } from '@prisma/client';
declare global { var __NAFBasePrisma: PrismaClient | undefined }
export const prisma = global.__NAFBasePrisma || new PrismaClient();
if(process.env.NODE_ENV!=='production') global.__NAFBasePrisma=prisma;
