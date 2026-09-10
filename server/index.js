import express from 'express';
import admin from 'firebase-admin';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
app.use(express.json());
app.use(cors());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Firebase Setup
try {
  const keyPath = path.join(__dirname, 'serviceAccountKey.json');
  const serviceAccount = JSON.parse(fs.readFileSync(keyPath, 'utf8'));

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
  console.log("Firebase Connected Successfully! 🔥");
} catch (error) {
  console.error("Firebase Connection Error: ❌", error.message);
}

const db = admin.firestore();
db.settings({ 
  ignoreUndefinedProperties: true 
});
// 1. Home Route (Ab browser par error nahi aayega)
app.get('/', (req, res) => {
  res.send("Backend Firebase ke sath ek dum mast chal raha hai! 🚀");
});

// 2. Task Create karne ka Route (POST)
app.post('/add-task', async (req, res) => {
  try {
    const { title, description, assignedTo, deadline } = req.body;
    const newTask = {
      title,
      description,
      assignedTo,
      deadline,
      status: "Pending",
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    };
    const response = await db.collection('tasks').add(newTask);
    res.status(201).json({ message: "Task added! ✅", id: response.id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Tasks dekhne ka Route (GET)
app.get('/get-tasks', async (req, res) => {
  try {
    const tasksSnapshot = await db.collection('tasks').get();
    const tasksList = tasksSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.status(200).json(tasksList);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// 4. Task DELETE karne ka route
app.delete('/delete-task/:id', async (req, res) => {
  try {
    const taskId = req.params.id;
    await db.collection('tasks').doc(taskId).delete();
    res.status(200).json({ message: "Task deleted successfully! 🗑️" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// Route to update task status
app.put('/update-task/:id', async (req, res) => {
  try {
    const taskId = req.params.id;
    const { status } = req.body;
    await db.collection('tasks').doc(taskId).update({ status });
    res.status(200).json({ message: "Status updated! 🚀" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT} 🌐`));