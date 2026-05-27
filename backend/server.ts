import express from "express";
import type { Request, Response } from "express-serve-static-core";
import mongoose from "mongoose";
import dotenv from "dotenv";
import Person from "./models/Person.js";

dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI as string;

// Middleware
app.use(express.json());

/**
 * DATABASE CONNECTION
 */
if (!MONGO_URI || !MONGO_URI.startsWith("mongodb")) {
  console.warn(
    "MONGO_URI is not configured or is invalid. Skipping MongoDB connection.",
  );
} else {
  mongoose.connect(MONGO_URI).catch((err: Error) => {
    console.error("MongoDB connection error:", err.message);
  });
}

// Connection events
mongoose.connection.on("connected", () => {
  console.log("✅ MongoDB connected successfully");
});

mongoose.connection.on("error", (err: Error) => {
  console.error("❌ MongoDB connection error:", err.message);
});

mongoose.connection.on("disconnected", () => {
  console.log("⚠️ MongoDB disconnected");
});

/**
 * ROOT ROUTE
 */
app.get("/", (_req: Request, res: Response) => {
  return res.status(200).json({
    message: "Server is running",
  });
});

/**
 * CHECKPOINT 1: CREATE AND SAVE A PERSON
 *
 * POST /api/person
 */
app.post("/api/person", async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      name: string;
      age: number;
      favoriteFoods: string[];
    };

    const { name, age, favoriteFoods } = body;

    const person = new Person({
      name,
      age,
      favoriteFoods,
    });

    const data = await person.save();

    return res.status(201).json({
      message: "Person created successfully",
      data,
    });
  } catch (error) {
    return res.status(500).json({
      error: (error as Error).message,
    });
  }
});

/**
 * CHECKPOINT 2: CREATE MANY PEOPLE
 *
 * POST /api/people
 */
app.post("/api/people", async (req: Request, res: Response) => {
  try {
    const arrayOfPeople = req.body as {
      name: string;
      age: number;
      favoriteFoods: string[];
    }[];

    const data = await Person.create(arrayOfPeople);

    return res.status(201).json({
      message: `${data.length} people created successfully`,
      data,
    });
  } catch (error) {
    return res.status(500).json({
      error: (error as Error).message,
    });
  }
});

/**
 * CHECKPOINT 3: FIND PEOPLE BY NAME
 *
 * GET /api/people/by-name/:name
 */
app.get("/api/people/by-name/:name", async (req: Request, res: Response) => {
  try {
    const name = String(req.params.name);

    const data = await Person.find({ name });

    return res.status(200).json({
      message: `Found ${data.length} person(s) with name: ${name}`,
      data,
    });
  } catch (error) {
    return res.status(500).json({
      error: (error as Error).message,
    });
  }
});

/**
 * CHECKPOINT 4: FIND ONE PERSON BY FAVORITE FOOD
 *
 * GET /api/people/by-food/:food
 */
app.get("/api/people/by-food/:food", async (req: Request, res: Response) => {
  try {
    const food = String(req.params.food);

    const data = await Person.findOne({
      favoriteFoods: food,
    });

    if (!data) {
      return res.status(404).json({
        message: `No person found who likes ${food}`,
      });
    }

    return res.status(200).json({
      message: `Found person who likes ${food}`,
      data,
    });
  } catch (error) {
    return res.status(500).json({
      error: (error as Error).message,
    });
  }
});

/**
 * CHECKPOINT 5: FIND PERSON BY ID
 *
 * GET /api/people/:id
 */
app.get("/api/people/:id", async (req: Request, res: Response) => {
  try {
    const personId = String(req.params.id);

    const data = await Person.findById(personId);

    if (!data) {
      return res.status(404).json({
        message: `Person with id ${personId} not found`,
      });
    }

    return res.status(200).json({
      message: "Person found",
      data,
    });
  } catch (error) {
    return res.status(500).json({
      error: (error as Error).message,
    });
  }
});

/**
 * CHECKPOINT 6: FIND BY ID, EDIT, THEN SAVE
 *
 * PUT /api/people/:id
 */
app.put("/api/people/:id", async (req: Request, res: Response) => {
  try {
    const personId = String(req.params.id);

    const person = await Person.findById(personId);

    if (!person) {
      return res.status(404).json({
        message: "Person not found",
      });
    }

    person.favoriteFoods.push("hamburger");

    person.markModified("favoriteFoods");

    const updatedPerson = await person.save();

    return res.status(200).json({
      message: "Person updated successfully",
      data: updatedPerson,
    });
  } catch (error) {
    return res.status(500).json({
      error: (error as Error).message,
    });
  }
});

/**
 * CHECKPOINT 7: FIND ONE AND UPDATE
 *
 * PUT /api/people/update-age/:name
 */
app.put("/api/people/update-age/:name", async (req: Request, res: Response) => {
  try {
    const name = String(req.params.name);

    const updatedPerson = await Person.findOneAndUpdate(
      { name },
      { age: 20 },
      {
        new: true,
      },
    );

    if (!updatedPerson) {
      return res.status(404).json({
        message: "Person not found",
      });
    }

    return res.status(200).json({
      message: "Age updated successfully",
      data: updatedPerson,
    });
  } catch (error) {
    return res.status(500).json({
      error: (error as Error).message,
    });
  }
});

/**
 * CHECKPOINT 8: DELETE ONE PERSON
 *
 * DELETE /api/people/:id
 */
app.delete("/api/people/:id", async (req: Request, res: Response) => {
  try {
    const personId = String(req.params.id);

    const deletedPerson = await Person.findByIdAndDelete(personId);

    if (!deletedPerson) {
      return res.status(404).json({
        message: "Person not found",
      });
    }

    return res.status(200).json({
      message: "Person deleted successfully",
      data: deletedPerson,
    });
  } catch (error) {
    return res.status(500).json({
      error: (error as Error).message,
    });
  }
});

/**
 * CHECKPOINT 9: DELETE MANY PEOPLE
 *
 * DELETE /api/people/delete-many/mary
 */
app.delete(
  "/api/people/delete-many/mary",
  async (_req: Request, res: Response) => {
    try {
      const result = await Person.deleteMany({
        name: "Mary",
      });

      return res.status(200).json({
        message: `${result.deletedCount} Mary(s) deleted`,
      });
    } catch (error) {
      return res.status(500).json({
        error: (error as Error).message,
      });
    }
  },
);

/**
 * CHECKPOINT 10: CHAIN SEARCH QUERY HELPERS
 *
 * GET /api/people/search/burritos
 */
app.get("/api/people/search/burritos", async (_req: Request, res: Response) => {
  try {
    const data = await Person.find({
      favoriteFoods: "burritos",
    })
      .sort({ name: 1 })
      .limit(2)
      .select("-age")
      .exec();

    return res.status(200).json({
      message: "Search completed successfully",
      data,
    });
  } catch (error) {
    return res.status(500).json({
      error: (error as Error).message,
    });
  }
});

/**
 * START SERVER
 */
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
