/**
 * MongoDB and Mongoose Checkpoint - Server Setup
 *
 * This file contains the complete implementation of a Node.js/Express server
 * with MongoDB/Mongoose integration, including all CRUD operations for the Person model.
 *
 * Features:
 * - Database connection to MongoDB Atlas
 * - Create, Read, Update, Delete operations
 * - Query helpers and filtering
 */

import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import Person from "./models/Person.js";

// Load environment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

// Middleware
app.use(express.json());

/**
 * DATABASE CONNECTION
 *
 * Connect to MongoDB Atlas using Mongoose with the following options:
 * - useNewUrlParser: true - Use the new URL parser instead of the deprecated one
 * - useUnifiedTopology: true - Use the new connection management engine
 */
if (!MONGO_URI || !MONGO_URI.startsWith("mongodb")) {
  console.warn(
    "MONGO_URI is not configured or is a placeholder. Skipping MongoDB connection.",
  );
} else {
  mongoose
    .connect(MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    } as mongoose.ConnectOptions)
    .catch((err) => {
      console.error("MongoDB connection error:", err);
      // do not exit here so the server can run for local development
    });
}

// Connection event handlers
mongoose.connection.on("connected", () => {
  console.log("✅ MongoDB connected successfully");
});

mongoose.connection.on("error", (err) => {
  console.error("❌ MongoDB connection error:", err);
});

mongoose.connection.on("disconnected", () => {
  console.log("⚠️  MongoDB disconnected");
});

/**
 * CHECKPOINT 1: CREATE AND SAVE A RECORD OF A MODEL
 *
 * POST /api/person
 * Creates a new person document with name, age, and favoriteFoods
 * Uses the Person constructor and calls save() with a callback
 */
app.post("/api/person", async (req: any, res: any) => {
  try {
    const { name, age, favoriteFoods } = req.body;

    // Create a new person instance using the Person constructor
    const person = new Person({ name, age, favoriteFoods });

    // Save the document to the database using async/await
    const data = await person.save();
    return res
      .status(201)
      .json({ message: "Person created successfully", data });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

/**
 * CHECKPOINT 2: CREATE MANY RECORDS WITH MODEL.CREATE()
 *
 * POST /api/people
 * Creates multiple person documents at once using Model.create()
 * Takes an array of person objects
 */
app.post("/api/people", async (req: any, res: any) => {
  try {
    const arrayOfPeople = req.body;
    const data = await Person.create(arrayOfPeople);
    const count = Array.isArray(data) ? data.length : 1;
    return res
      .status(201)
      .json({ message: `${count} people created successfully`, data });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

/**
 * CHECKPOINT 3: USE MODEL.FIND() TO SEARCH YOUR DATABASE
 *
 * GET /api/people/by-name/:name
 * Finds all people with a given name
 * Returns an array of Person documents
 */
app.get("/api/people/by-name/:name", async (req: any, res: any) => {
  try {
    const { name } = req.params;
    const data = await Person.find({ name });
    return res.status(200).json({
      message: `Found ${data.length} person(s) with name: ${name}`,
      data,
    });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

/**
 * CHECKPOINT 4: USE MODEL.FINDONE() TO RETURN A SINGLE MATCHING DOCUMENT
 *
 * GET /api/people/by-food/:food
 * Finds a single person who has a given food in their favorite foods
 * Returns one Person document
 */
app.get("/api/people/by-food/:food", async (req: any, res: any) => {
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
    return res.status(500).json({ error: (error as Error).message });
  }
});

/**
 * CHECKPOINT 5: USE MODEL.FINDBYID() TO SEARCH BY _ID
 *
 * GET /api/people/:id
 * Finds a person by their MongoDB _id
 * Returns one Person document
 */
app.get("/api/people/:id", async (req: any, res: any) => {
  try {
    const personId = req.params.id;
    const data = await Person.findById(personId);
    if (!data)
      return res
        .status(404)
        .json({ message: `Person with id ${personId} not found` });
    return res.status(200).json({ message: "Person found", data });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

/**
 * CHECKPOINT 6: CLASSIC UPDATES - FIND, EDIT, THEN SAVE
 *
 * PUT /api/people/:id/add-food/:food
 * Finds a person by _id, adds a food to their favorites, then saves
 * Returns the updated Person document
 */
app.put("/api/people/:id/add-food/:food", async (req: any, res: any) => {
  try {
    const personId = req.params.id;
    const food = req.params.food;
    const person = await Person.findById(personId);
    if (!person)
      return res
        .status(404)
        .json({ message: `Person with id ${personId} not found` });

    person.favoriteFoods.push(food);
    // markModified not required when schema defines array of strings, but keep for safety
    try {
      (person as any).markModified?.("favoriteFoods");
    } catch {}

    const updatedPerson = await person.save();
    return res.status(200).json({
      message: `Added ${food} to ${person.name}'s favorite foods`,
      data: updatedPerson,
    });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

/**
 * CHECKPOINT 7: NEW UPDATES USING MODEL.FINDONEANDUPDATE()
 *
 * PUT /api/people/update-age/:name
 * Finds a person by name and updates their age to 20
 * Uses the { new: true } option to return the updated document
 */
app.put("/api/people/update-age/:name", async (req: any, res: any) => {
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
    return res.status(200).json({
      message: `Updated ${personName}'s age to ${age}`,
      data: updatedPerson,
    });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

/**
 * CHECKPOINT 8: DELETE ONE DOCUMENT USING MODEL.FINDBYIDANDREMOVE
 *
 * DELETE /api/people/:id
 * Deletes a person by their _id
 * Note: findByIdAndRemove is deprecated, using findByIdAndDelete instead
 */
app.delete("/api/people/:id", async (req: any, res: any) => {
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
    return res.status(500).json({ error: (error as Error).message });
  }
});

/**
 * CHECKPOINT 9: DELETE MANY DOCUMENTS WITH MODEL.REMOVE()
 *
 * DELETE /api/people/by-name/:name
 * Deletes all people with a specific name
 * Returns the outcome of the operation including the number of deleted items
 */
app.delete("/api/people/by-name/:name", async (req: any, res: any) => {
  try {
    const personName = req.params.name;
    const result = await Person.deleteMany({ name: personName });
    return res.status(200).json({
      message: `Deleted ${result.deletedCount} person(s) with name: ${personName}`,
      result,
    });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

/**
 * CHECKPOINT 10: CHAIN SEARCH QUERY HELPERS
 *
 * GET /api/people/search/burritos
 * Finds people who like burritos, sorts them by name, limits to 2 results,
 * and hides their age field
 * Chains: find() -> sort() -> limit() -> select() -> exec()
 */
app.get("/api/people/search/burritos", async (req: any, res: any) => {
  try {
    const data = await Person.find({ favoriteFoods: "burritos" })
      .sort({ name: 1 })
      .limit(2)
      .select("-age");
    return res.status(200).json({
      message: "People who like burritos (top 2, sorted by name)",
      count: data.length,
      data,
    });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

/**
 * HEALTH CHECK ENDPOINT
 *
 * GET /
 * Simple endpoint to check if the server is running
 */
app.get("/", (req: express.Request, res: express.Response) => {
  res.status(200).json({
    message: "MongoDB & Mongoose Checkpoint Server is running",
    endpoints: {
      "POST /api/person": "Create a single person",
      "POST /api/people": "Create multiple people",
      "GET /api/people/by-name/:name": "Find all people by name",
      "GET /api/people/by-food/:food": "Find one person by favorite food",
      "GET /api/people/:id": "Find person by ID",
      "PUT /api/people/:id/add-food/:food": "Add food to person's favorites",
      "PUT /api/people/update-age/:name": "Update person's age by name",
      "DELETE /api/people/:id": "Delete person by ID",
      "DELETE /api/people/by-name/:name": "Delete all people by name",
      "GET /api/people/search/burritos":
        "Find people who like burritos (chained queries)",
    },
  });
});

/**
 * ERROR HANDLING
 * Handle 404 errors for routes that don't exist
 */
app.use((req: express.Request, res: express.Response) => {
  res.status(404).json({
    message: "Route not found",
    path: req.path,
  });
});

/**
 * START THE SERVER
 * Listen on the specified port
 */
app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📝 Make sure your MONGO_URI is set in the .env file`);
});
