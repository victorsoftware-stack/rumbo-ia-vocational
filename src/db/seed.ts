import { getDb, isDatabaseConfigured } from "./index";
import {
  assessmentVersions,
  careerDimensionWeights,
  careers,
  questions,
  vocationalDimensions,
} from "./schema";
import {
  CAREERS,
  DIMENSION_CODES,
  QUESTIONS,
  VOCATIONAL_DIMENSIONS,
} from "../data/vocational-data";
import { eq } from "drizzle-orm";

async function seed() {
  if (!isDatabaseConfigured()) {
    console.log("Skipping DB seed: DATABASE_URL is not configured.");
    return;
  }

  const db = getDb();

  console.log("Seeding RIASEC vocational dimensions...");
  for (let i = 0; i < VOCATIONAL_DIMENSIONS.length; i++) {
    const dim = VOCATIONAL_DIMENSIONS[i];
    await db
      .insert(vocationalDimensions)
      .values({
        code: dim.code,
        nameEs: dim.nameEs,
        nameEn: dim.nameEn,
        descriptionEs: dim.descriptionEs,
        descriptionEn: dim.descriptionEn,
        colorHex: dim.colorHex,
        sortOrder: i + 1,
      })
      .onConflictDoNothing();
  }

  console.log("Seeding assessment version v1...");
  const [existingVersion] = await db
    .select()
    .from(assessmentVersions)
    .where(eq(assessmentVersions.versionCode, "riasec-v1"));

  let versionId = existingVersion?.id;
  if (!versionId) {
    const [inserted] = await db
      .insert(assessmentVersions)
      .values({
        versionCode: "riasec-v1",
        titleEs: "Evaluación Vocacional RIASEC v1",
        titleEn: "RIASEC Vocational Assessment v1",
        isActive: true,
      })
      .returning();
    versionId = inserted.id;

    for (const q of QUESTIONS) {
      await db.insert(questions).values({
        versionId,
        sectionNumber: q.sectionNumber,
        sortOrder: q.sortOrder,
        dimensionCode: q.dimensionCode,
        textEs: q.textEs,
        textEn: q.textEn,
        weight: q.weight.toFixed(4),
      });
    }
  }

  console.log(`Seeding ${CAREERS.length} careers...`);
  for (const c of CAREERS) {
    const [existingCareer] = await db
      .select()
      .from(careers)
      .where(eq(careers.slug, c.slug));

    let careerId = existingCareer?.id;
    if (!careerId) {
      const [inserted] = await db
        .insert(careers)
        .values({
          slug: c.slug,
          nameEs: c.nameEs,
          nameEn: c.nameEn,
          areaEs: c.areaEs,
          areaEn: c.areaEn,
          level: c.level,
          descriptionEs: c.descriptionEs,
          descriptionEn: c.descriptionEn,
          durationSemesters: c.durationSemesters,
          demandLevel: c.demandLevel,
          subjectsEs: c.subjectsEs,
          subjectsEn: c.subjectsEn,
          skillsEs: c.skillsEs,
          skillsEn: c.skillsEn,
          workEnvironmentsEs: c.workEnvironmentsEs,
          workEnvironmentsEn: c.workEnvironmentsEn,
          relatedSlugs: c.relatedSlugs,
          isActive: true,
        })
        .returning();
      careerId = inserted.id;

      for (const code of DIMENSION_CODES) {
        await db
          .insert(careerDimensionWeights)
          .values({
            careerId,
            dimensionCode: code,
            weight: c.weights[code].toFixed(4),
          })
          .onConflictDoNothing();
      }
    }
  }

  console.log("Seed completed successfully.");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
