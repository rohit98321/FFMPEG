import express from "express";
import cors from "cors";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import path from "path";
import fs from "fs";
import { exec } from "child_process"; //watch out
import { stderr } from "process";

const app = express();

//multer middleware
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./uploads");
  },
  filename: function (req, file, cb) {
    cb(null, file.fieldname + "-" + uuidv4() + path.extname(file.originalname));
  },
});

//multer configuration
const upload = multer({ storage: storage });

app.use(
  cors({
    origin: ["http://localhost:8000", "http://localhost:3000"],
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static("uploads"));

app.get("/", (req, res) => {
  res.json({ message: "hello world" });
});

app.post("/upload", upload.single("file"), (req, res) => {
  console.log("file uploaded");
  const lessonId = uuidv4();
  const videoPath = req.file.path;
  const outputPath = `./uploads/courese/${lessonId}`;
  const hlsPath = `${outputPath}/index.m3u8`;
  console.log(hlsPath);

  if (!fs.existsSync(outputPath)) {
    fs.mkdirSync(outputPath, { recursive: true });
  }

  //ffpeg
  const ffmpegCommand = `ffmpeg -i ${videoPath} -codec:v libx264 -codec:a aac \
  -hls_time 10 -hls_playlist_type vod \
  -hls_segment_filename "${outputPath}/segment%03d.ts" \
  -start_number 0 ${hlsPath}`;


  exec(ffmpegCommand,(error,stdout,stderr)=>{
    if(error){
        console.log(`exec error : ${error}`);
    }
    console.log(`stdout : ${stdout}`);
    console.log(`stderr : ${stderr}`);

    const videoUrl=`http://localhost:8000/uploads/coureses/${lessonId}/index.m3u8`

    res.json({
        message:"video converted to HLS format",
        videoUrl:videoUrl,
        lessonId:lessonId
    })
  })
  });


app.listen(8000, () => {
  console.log("server running on port  8000");
});
