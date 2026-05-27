/**
 * Runtime server (compiled JS)
 * This file mirrors backend/server.ts but is plain JavaScript so Node can run it directly.
 */
import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import Person from "./models/Person.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

app.use(express.json());
// Minimal CORS middleware for local development
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(200);
  next();
});

if (!MONGO_URI || !MONGO_URI.startsWith("mongodb")) {
  console.warn(
    "MONGO_URI is not configured or is a placeholder. Skipping MongoDB connection.",
  );
} else {
  mongoose
    .connect(MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    })
    .catch((err) => {
      console.error("MongoDB connection error:", err);
      // don't exit here so the server can run for local dev
    });
}

mongoose.connection.on("connected", () => {
  console.log("✅ MongoDB connected successfully");
});

mongoose.connection.on("error", (err) => {
  console.error("❌ MongoDB connection error:", err);
});

mongoose.connection.on("disconnected", () => {
  console.log("⚠️  MongoDB disconnected");
});

app.post("/api/person", async (req, res) => {
  try {
    const { name, age, favoriteFoods } = req.body;
    const person = new Person({ name, age, favoriteFoods });
    const data = await person.save();
    return res
      .status(201)
      .json({ message: "Person created successfully", data });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.post("/api/people", async (req, res) => {
  try {
    const arrayOfPeople = req.body;
    const data = await Person.create(arrayOfPeople);
    const count = Array.isArray(data) ? data.length : 1;
    return res
      .status(201)
      .json({ message: `${count} people created successfully`, data });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.get("/api/people/by-name/:name", async (req, res) => {
  try {
    const { name } = req.params;
    const data = await Person.find({ name });
    return res
      .status(200)
      .json({
        message: `Found ${data.length} person(s) with name: ${name}`,
        data,
      });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.get("/api/people/by-food/:food", async (req, res) => {
  try {
    const food = req.params.food;
    const data = await Person.findOne({ favoriteFoods: food });
    if (!data)
      return res
        .status(404)
        .json({ message: `No person found who likes ${food}` });
    return res
      .status(200)
      .json({ message: `Found person who likes ${food}`, data });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.get("/api/people/:id", async (req, res) => {
  try {
    const personId = req.params.id;
    const data = await Person.findById(personId);
    if (!data)
      return res
        .status(404)
        .json({ message: `Person with id ${personId} not found` });
    return res.status(200).json({ message: "Person found", data });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.put("/api/people/:id/add-food/:food", async (req, res) => {
  try {
    const personId = req.params.id;
    const food = req.params.food;
    const person = await Person.findById(personId);
    if (!person)
      return res
        .status(404)
        .json({ message: `Person with id ${personId} not found` });

    person.favoriteFoods.push(food);
    try {
      person.markModified && person.markModified("favoriteFoods");
    } catch {}
    const updatedPerson = await person.save();
    return res
      .status(200)
      .json({
        message: `Added ${food} to ${person.name}'s favorite foods`,
        data: updatedPerson,
      });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.put("/api/people/update-age/:name", async (req, res) => {
  try {
    const personName = req.params.name;
    const { age } = req.body;
    const updatedPerson = await Person.findOneAndUpdate(
      { name: personName },
      { age },
      { new: true },
    );
    if (!updatedPerson)
      return res
        .status(404)
        .json({ message: `Person with name ${personName} not found` });
    return res
      .status(200)
      .json({
        message: `Updated ${personName}'s age to ${age}`,
        data: updatedPerson,
      });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.delete("/api/people/:id", async (req, res) => {
  try {
    const personId = req.params.id;
    const deletedPerson = await Person.findByIdAndDelete(personId);
    if (!deletedPerson)
      return res
        .status(404)
        .json({ message: `Person with id ${personId} not found` });
    return res
      .status(200)
      .json({ message: "Person deleted successfully", data: deletedPerson });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.delete("/api/people/by-name/:name", async (req, res) => {
  try {
    const personName = req.params.name;
    const result = await Person.deleteMany({ name: personName });
    return res
      .status(200)
      .json({
        message: `Deleted ${result.deletedCount} person(s) with name: ${personName}`,
        result,
      });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.get("/api/people/search/burritos", async (req, res) => {
  try {
    const data = await Person.find({ favoriteFoods: "burritos" })
      .sort({ name: 1 })
      .limit(2)
      .select("-age");
    return res
      .status(200)
      .json({
        message: "People who like burritos (top 2, sorted by name)",
        count: data.length,
        data,
      });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.get("/", (req, res) => {
  res
    .status(200)
    .json({ message: "MongoDB & Mongoose Checkpoint Server is running" });
});

app.use((req, res) => {
  res.status(404).json({ message: "Route not found", path: req.path });
});

app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log("📝 Make sure your MONGO_URI is set in the .env file");
});
