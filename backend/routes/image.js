// const express = require("express");
// const multer = require("multer");
// const { exec } = require("child_process");
// const router = express.Router();

// const upload = multer({ dest: "uploads/" });

// router.post("/scan", upload.single("image"), (req, res) => {
//   exec(`python ml/detect.py ${req.file.path}`, (err, stdout) => {
//     if (err) return res.status(500).json({ error: "ML fail" });
//     res.json(JSON.parse(stdout));
//   });
// });

// module.exports = router;


const express = require("express");
const multer = require("multer");
const { execFile } = require("child_process");
const fs = require("fs");
const path = require("path");

const router = express.Router();

// Store files in 'uploads' folder
const upload = multer({ dest: "uploads/" });
router.get('/scan',(req,res)=>{
  res.send({name:"hELLO"})
})
router.post("/scan", upload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const imagePath = path.resolve(req.file.path);

  // Use execFile for safety (avoids shell injection)
  execFile("python", ["ml/detect.py", imagePath], (err, stdout, stderr) => {
    // Delete uploaded file after processing
    fs.unlink(imagePath, () => {});

    if (err) {
      console.error(err, stderr);
      return res.status(500).json({ error: "ML detection failed" });
    }

    try {
      // Remove newlines before parsing JSON
      const output = JSON.parse(stdout);
      res.json(output);
    } catch (e) {
      console.error("JSON parse error:", stdout);
      res.status(500).json({ error: "Invalid JSON from ML script" });
    }
  });
});

module.exports = router;
