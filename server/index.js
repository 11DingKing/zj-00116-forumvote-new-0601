const express = require("express");
const cors = require("cors");
const path = require("path");
const db = require("./database");
const initDemoData = require("./initData");

const authRoutes = require("./routes/auth");
const forumRoutes = require("./routes/forums");
const registrationRoutes = require("./routes/registrations");
const ratingRoutes = require("./routes/ratings");
const questionRoutes = require("./routes/questions");
const statsRoutes = require("./routes/stats");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/forums", forumRoutes);
app.use("/api/registrations", registrationRoutes);
app.use("/api/ratings", ratingRoutes);
app.use("/api/questions", questionRoutes);
app.use("/api/stats", statsRoutes);

app.use(express.static(path.join(__dirname, "..", "client", "build")));

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "client", "build", "index.html"));
});

initDemoData();

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
