import { Router } from "express";
import fs from "fs";
import Question from "../models/Question.js";
import Lesson from "../models/Lesson.js";

const r = Router();

/**
 * GET /admin/import
 * Simple form page (EJS) to import JSON by path and create a lesson.
 */
r.get("/import", (req, res) => {
  res.render("admin_import", { title: "Import", ok: !!req.query.ok });
});



r.get("/debug/lesson/:slug", async (req, res) => {
  const lesson = await Lesson.findOne({ slug: req.params.slug });
  if (!lesson) return res.json({ foundLesson: false });
  const count = await Question.countDocuments({ question_id: { $in: lesson.questionIds } });
  res.json({
    foundLesson: true,
    slug: lesson.slug,
    title: lesson.title,
    questionIdCount: lesson.questionIds.length,
    existingQuestionsInDB: count,
    sampleIds: lesson.questionIds.slice(0, 5)
  });
});
/**
 * POST /admin/import
 * body: { jsonPath, lessonSlug?, lessonTitle?, topic? }
 * Upserts questions from the JSON. Optionally creates/updates a Lesson using all IDs.
 */
r.post("/import", async (req, res) => {
  const { jsonPath, lessonSlug, lessonTitle, topic = "Kinematics" } = req.body;

  // Read the file from local disk (absolute path recommended)
  const raw = fs.readFileSync(jsonPath, "utf-8");
  const data = JSON.parse(raw);

  // Upsert questions
  for (const q of data) {
    await Question.findOneAndUpdate({ question_id: q.question_id }, q, { upsert: true });
  }

  // Optional: create/update lesson containing all question_ids in the file
  if (lessonSlug) {
    await Lesson.findOneAndUpdate(
      { slug: lessonSlug },
      {
        slug: lessonSlug,
        title: lessonTitle || lessonSlug,
        topic,
        objectives: ["Practice core kinematics concepts & calculations"],
        questionIds: data.map(d => d.question_id)
      },
      { upsert: true }
    );
  }

  res.redirect("/admin/import?ok=1");
});

export default r;
