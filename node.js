/*
1. What is the Node.js Event Loop?
Node.js uses an asynchronous, non-blocking, single-threaded model to avoid latency. 
Heavy or async tasks (like timers, files, or network/OS operations) are handled in the background via libuv and the OS, 
while the Event Loop cycles through its phases and sends ready callbacks to the Call Stack when it's free.

2. What is Libuv and What Role Does It Play in Node.js?
Libuv is a multi-platform C library that provides Node.js with the Event Loop, a default Thread Pool (4 threads), 
and asynchronous I/O / OS support. Its role in Node.js is to handle background tasks and non-blocking operations without overloading the main thread, 
reducing latency and keeping the application fast and efficient.

3. How Does Node.js Handle Asynchronous Operations Under the Hood?
Under the hood, synchronous code runs directly on the Call Stack, 
while asynchronous tasks are offloaded in the background via libuv (using the OS or the Thread Pool) so the main thread isn't blocked. 
Once a background task finishes, the Event Loop cycles through its phases, picks up ready callbacks, and pushes them to the Call Stack once it is empty to be executed.

4. What is the Difference Between the Call Stack, Event Queue, and Event Loop in Node.js?
The Call Stack executes synchronous code and ready callbacks one by one (LIFO). Once async tasks finish and are ready, 
their callbacks are placed into the Event Queue in FIFO order. The Event Loop (part of libuv) cycles through its phases, 
checks when the Call Stack is empty, and pushes waiting callbacks from the queue to the Call Stack for execution.

5. What is the Node.js Thread Pool and How to Set the Thread Pool Size?
The Thread Pool is a pool of worker threads provided by libuv (defaulting to 4 threads) to handle heavy background tasks off the main thread, 
keeping the main thread free to accept new tasks without blocking. You can set its size (e.g., to 6 or 8) using the UV_THREADPOOL_SIZE environment variable—either before running Node in the terminal or in code via process.env.UV_THREADPOOL_SIZE.

6. How Does Node.js Handle Blocking and Non-Blocking Code Execution?
Node.js is designed around non-blocking execution: non-blocking tasks are offloaded in the background via libuv (using the OS or the Thread Pool, 
which defaults to 4 threads), keeping the main thread free to handle new tasks. 
Blocking code halts further execution on the main thread until it finishes, increasing load and latency, so it should be avoided to keep the application responsive.
 */

const express = require("express");
const fs = require("node:fs");
const path = require("node:path");

const app = express();
const port = 3000;
const usersFilePath = path.join(__dirname, "users.json");

app.use(express.json());

// =====================================================================
// 1. Create an API that adds a new user to your users stored in a JSON file.
//    (Note: Ensure the email of the new user doesn't exist before)
// URL: POST /user
// =====================================================================
app.post("/user", (req, res) => {
  const { name, age, email } = req.body;
  const users = JSON.parse(fs.readFileSync(usersFilePath, "utf8") || "[]");

  const emailExists = users.some((u) => u.email === email);
  if (emailExists) {
    return res.json({ message: "Email already exists." });
  }

  const nextId =
    users.length > 0 ? Math.max(...users.map((u) => Number(u.id) || 0)) + 1 : 1;

  users.push({ id: nextId, name, age, email });
  fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));

  return res.json({ message: "User added successfully." });
});

// =====================================================================
// 2. Create an API that updates an existing user's name, age, or email by ID.
//    The user ID should be retrieved from the params.
//    (Note: You need to map over the users array and update the specific user)
// URL: PATCH /user/:id
// =====================================================================
app.patch("/user/:id", (req, res) => {
  const id = Number(req.params.id);
  const { name, age, email } = req.body;
  const users = JSON.parse(fs.readFileSync(usersFilePath, "utf8") || "[]");

  const userIndex = users.findIndex((u) => Number(u.id) === id);
  if (userIndex === -1) {
    return res.json({ message: "User ID not found." });
  }

  if (email !== undefined) {
    const emailTaken = users.some(
      (u, idx) => idx !== userIndex && u.email === email,
    );
    if (emailTaken) {
      return res.json({ message: "Email already exists." });
    }
  }

  const updatedUsers = users.map((u, idx) => {
    if (idx !== userIndex) return u;
    return {
      ...u,
      ...(name !== undefined ? { name } : {}),
      ...(age !== undefined ? { age } : {}),
      ...(email !== undefined ? { email } : {}),
    };
  });

  fs.writeFileSync(usersFilePath, JSON.stringify(updatedUsers, null, 2));
  return res.json({ message: "User age updated successfully." });
});

// =====================================================================
// 3. Create an API that deletes a user by ID from the JSON file.
//    The user ID should be retrieved from the params.
//    (Note: You need to filter out the user with the given ID)
// URL: DELETE /user/:id
// =====================================================================
app.delete("/user/:id", (req, res) => {
  const id = Number(req.params.id);
  const users = JSON.parse(fs.readFileSync(usersFilePath, "utf8") || "[]");

  const exists = users.some((u) => Number(u.id) === id);
  if (!exists) {
    return res.json({ message: "User ID not found." });
  }

  const filteredUsers = users.filter((u) => Number(u.id) !== id);
  fs.writeFileSync(usersFilePath, JSON.stringify(filteredUsers, null, 2));

  return res.json({ message: "User deleted successfully." });
});

// =====================================================================
// 4. Create an API that gets a user by name from the JSON file.
// URL: GET /user/getByName
// =====================================================================
app.get("/user/getByName", (req, res) => {
  const { name } = req.query;
  const users = JSON.parse(fs.readFileSync(usersFilePath, "utf8") || "[]");

  if (!name) {
    return res.json({ message: "User name not found." });
  }

  const user = users.find(
    (u) => String(u.name).toLowerCase() === String(name).toLowerCase(),
  );

  if (!user) {
    return res.json({ message: "User name not found." });
  }

  return res.json(user);
});

// =====================================================================
// 5. Create an API that gets all users from the JSON file.
// URL: GET /user
// =====================================================================
app.get("/user", (req, res) => {
  const users = JSON.parse(fs.readFileSync(usersFilePath, "utf8") || "[]");
  return res.json(users);
});

// =====================================================================
// 7. Create an API that filters users by minimum age.
// URL: GET /user/filter
// =====================================================================
app.get("/user/filter", (req, res) => {
  const minAge = Number(req.query.minAge);
  const users = JSON.parse(fs.readFileSync(usersFilePath, "utf8") || "[]");

  if (req.query.minAge === undefined || Number.isNaN(minAge)) {
    return res.json({ message: "no user found" });
  }

  const filteredUsers = users.filter((u) => Number(u.age) >= minAge);

  if (filteredUsers.length === 0) {
    return res.json({ message: "no user found" });
  }

  return res.json(filteredUsers);
});

// =====================================================================
// 6. Create an API that gets user by ID from the JSON file.
// URL: GET /user/:id
// =====================================================================
app.get("/user/:id", (req, res) => {
  const id = Number(req.params.id);
  const users = JSON.parse(fs.readFileSync(usersFilePath, "utf8") || "[]");

  const user = users.find((u) => Number(u.id) === id);
  if (!user) {
    return res.json({ message: "User not found." });
  }

  return res.json(user);
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
