import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { scoreDeclaration } from "../lib/mockML";

const prisma = new PrismaClient();

const HS_CODES = ["8471.30", "6109.10", "2710.12", "8703.23", "0901.11", "3004.90", "7208.51", "8517.12", "6204.62", "8528.72"];
const COUNTRIES = ["China", "India", "Turkey", "Germany", "Vietnam", "USA", "Brazil", "Thailand", "Japan", "South Korea"];
const SUPPLIERS = [
    "Shenzhen Electronics Co.", "Mumbai Textiles Ltd", "Istanbul Trading AG",
    "Berlin Auto Parts GmbH", "Hanoi Garments JSC", "Portland Machinery Inc",
    "São Paulo Commodities", "Bangkok Rice Export", "Tokyo Components KK", "Seoul Tech Corp",
];

async function main() {
    console.log("Seeding database...");

    // Clean
    await prisma.appeal.deleteMany();
    await prisma.declaration.deleteMany();
    await prisma.user.deleteMany();

    // Users
    const hash = await bcrypt.hash("password123", 10);

    const importer = await prisma.user.create({
        data: { email: "importer@example.com", password: hash, name: "Kwame Asante", role: "IMPORTER" },
    });

    const reviewer = await prisma.user.create({
        data: { email: "reviewer@gra.gov.gh", password: hash, name: "Ama Serwaa", role: "REVIEWER" },
    });

    console.log(`Created users: ${importer.email}, ${reviewer.email}`);

    // 10 declarations
    for (let i = 0; i < 10; i++) {
        const hsCode = HS_CODES[i];
        const origin = COUNTRIES[i];
        const declaredValue = Math.round((5000 + Math.random() * 95000) * 100) / 100;
        const supplier = SUPPLIERS[i];

        const { riskScore, riskTrack, shapExplanation } = scoreDeclaration(hsCode, declaredValue, origin);

        const declaration = await prisma.declaration.create({
            data: {
                importerId: importer.id,
                hsCode,
                originCountry: origin,
                declaredValue,
                quantity: Math.floor(Math.random() * 50) + 1,
                supplierName: supplier,
                riskScore,
                riskTrack,
                status: riskTrack === "GREEN" ? "APPROVED" : "UNDER_REVIEW",
                shapExplanation: JSON.stringify(shapExplanation),
                benchmarkSources: JSON.stringify([
                    { name: "LME Metal Index", timestamp: new Date().toISOString() },
                    { name: "UNCTAD Trade Database", timestamp: new Date().toISOString() },
                    { name: "Ghana Port Authority", timestamp: new Date().toISOString() },
                ]),
                createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000), // random date within last 30 days
            },
        });

        // Create appeal for AMBER/RED
        if (riskTrack !== "GREEN") {
            const slaHours = riskTrack === "RED" ? 24 : 72;
            await prisma.appeal.create({
                data: {
                    declarationId: declaration.id,
                    slaDeadline: new Date(Date.now() + slaHours * 60 * 60 * 1000),
                },
            });
        }

        console.log(`  Declaration ${i + 1}: HS ${hsCode} | ${origin} | $${declaredValue.toLocaleString()} | ${riskTrack}`);
    }

    console.log("Seed complete!");
}

main()
    .catch((e) => { console.error(e); process.exit(1); })
    .finally(() => prisma.$disconnect());
