const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Configure submissions directory
const SUBMISSIONS_DIR = '/home/team/shared/submissions';
if (!fs.existsSync(SUBMISSIONS_DIR)) {
  fs.mkdirSync(SUBMISSIONS_DIR, { recursive: true });
}

// Multer storage configuration for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, SUBMISSIONS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// API Endpoint to handle task submission
app.post('/api/submit-task', upload.single('taskFile'), (req, res) => {
  try {
    const { name, email, taskDetails, serviceType } = req.body;
    
    if (!name || !email || !taskDetails) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please provide name, email, and task details.' 
      });
    }

    const submission = {
      id: Date.now().toString(),
      name,
      email,
      serviceType: serviceType || 'General Task',
      taskDetails,
      file: req.file ? {
        filename: req.file.filename,
        originalname: req.file.originalname,
        path: req.file.path,
        size: req.file.size
      } : null,
      submittedAt: new Date().toISOString(),
      status: 'pending'
    };

    // Save submission to a shared JSON file for easy tracking by lead/operator
    const tasksFilePath = path.join(SUBMISSIONS_DIR, 'tasks.json');
    let submissionsList = [];
    
    if (fs.existsSync(tasksFilePath)) {
      try {
        const fileContent = fs.readFileSync(tasksFilePath, 'utf8');
        submissionsList = JSON.parse(fileContent);
      } catch (err) {
        console.error('Error reading submissions file:', err);
      }
    }
    
    submissionsList.push(submission);
    fs.writeFileSync(tasksFilePath, JSON.stringify(submissionsList, null, 2), 'utf8');

    console.log(`[Submission] New task submitted by ${email}: ID ${submission.id}`);

    res.status(200).json({
      success: true,
      message: 'Your task has been successfully submitted! Our team will review it and deliver the results within 24 hours.'
    });

  } catch (error) {
    console.error('Submission error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'An unexpected error occurred. Please try again or contact support.' 
    });
  }
});

// Start server on 0.0.0.0
app.listen(PORT, '0.0.0.0', () => {
  console.log(`QuickTask Lab website is running on port ${PORT}`);
});
