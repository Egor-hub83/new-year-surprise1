const $ = (id) => document.getElementById(id);
const intro = $("intro"), formSection = $("formSection"), resultSection = $("resultSection");
let photoUrl = null;
let faceObjectUrl = null;
let currentStory = null;
let faceDetectorPromise = null;

$("startBtn").addEventListener("click", () => { intro.classList.add("hidden"); formSection.classList.remove("hidden"); window.scrollTo({top:0,behavior:"smooth"}); });
$("backBtn").addEventListener("click", () => { formSection.classList.add("hidden"); intro.classList.remove("hidden"); });
$("editBtn").addEventListener("click", () => { resultSection.classList.add("hidden"); formSection.classList.remove("hidden"); window.scrollTo({top:0,behavior:"smooth"}); });
$("newBtn").addEventListener("click", () => { resultSection.classList.add("hidden"); formSection.classList.add("hidden"); intro.classList.remove("hidden"); window.scrollTo({top:0,behavior:"smooth"}); });

document.querySelectorAll('input[name="style"]').forEach(input => {
  input.addEventListener("change", () => {
    document.querySelectorAll(".style-card").forEach(card => card.classList.remove("selected"));
    input.closest(".style-card").classList.add("selected");
  });
});
async function getFaceDetector() {
  if (!faceDetectorPromise) {
    faceDetectorPromise = (async () => {
      const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm");
      const fileset = await vision.FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm");
      return vision.FaceDetector.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite" },
        runningMode: "IMAGE",
        minDetectionConfidence: 0.45
      });
    })();
  }
  return faceDetectorPromise;
}

async function makeFaceCrop(file) {
  const bitmap = await createImageBitmap(file);
  let crop;
  try {
    const detector = await getFaceDetector();
    const result = detector.detect(bitmap);
    const box = result.detections?.[0]?.boundingBox;
    if (!box) throw new Error("Лицо не найдено");
    const side = Math.max(box.width, box.height) * 1.42;
    const cx = box.originX + box.width / 2;
    const cy = box.originY + box.height * 0.49;
    const sx = Math.max(0, Math.min(bitmap.width - side, cx - side / 2));
    const sy = Math.max(0, Math.min(bitmap.height - side, cy - side / 2));
    crop = { sx, sy, sw: Math.min(side, bitmap.width - sx), sh: Math.min(side, bitmap.height - sy), detected: true };
  } catch (error) {
    // If the model cannot load (for example, offline), use a centered portrait crop.
    const side = Math.min(bitmap.width, bitmap.height) * 0.62;
    crop = { sx: (bitmap.width - side) / 2, sy: (bitmap.height - side) * 0.34, sw: side, sh: side, detected: false };
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(256, 256, 250, 254, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(bitmap, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, 512, 512);
  ctx.restore();
  bitmap.close?.();
  return new Promise(resolve => canvas.toBlob(blob => resolve({ blob, detected: crop.detected }), "image/png"));
}

$("facePhoto").addEventListener("change", async (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  if (!["image/jpeg","image/png","image/webp"].includes(file.type)) {
    event.target.value = ""; $("fileHint").textContent = "Выбери JPG, PNG или WebP"; return;
  }
  if (file.size > 10 * 1024 * 1024) {
    event.target.value = ""; $("fileHint").textContent = "Файл должен быть меньше 10 МБ"; return;
  }
  $("faceStatus").textContent = "Ищем лицо на фотографии…";
  $("fileHint").textContent = "Обрабатываем фото на устройстве…";
  try {
    const result = await makeFaceCrop(file);
    if (!result.blob) throw new Error("Не удалось обработать фото");
    if (faceObjectUrl) URL.revokeObjectURL(faceObjectUrl);
    faceObjectUrl = URL.createObjectURL(result.blob);
    photoUrl = faceObjectUrl;
    $("fileHint").textContent = file.name + " · обработано на устройстве";
    $("faceStatus").textContent = result.detected ? "Лицо найдено и вырезано. Оно появится на персонаже." : "Модель распознавания недоступна — использована центральная обрезка фото.";
    const preview = $("facePhotoPreview");
    preview.src = photoUrl;
    preview.hidden = false;
  } catch (error) {
    $("faceStatus").textContent = "Не удалось обработать фото. Попробуй другое, где лицо хорошо видно.";
    $("fileHint").textContent = "Выбери другое фото лица";
  }
});

$("storyForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  currentStory = {
    name: String(data.get("personName") || "").trim(),
    petName: String(data.get("petName") || "").trim(),
    pet: String(data.get("petType") || "🐾"),
    hat: String(data.get("hatColor") || "red"),
    style: "realistic"
  };
  if (!currentStory.name || !currentStory.petName) return;
  renderStory();
  formSection.classList.add("hidden");
  resultSection.classList.remove("hidden");
  window.scrollTo({top:0,behavior:"smooth"});
});

function renderStory() {
  const s = currentStory;
  $("greetingTitle").textContent = `С Новым годом, ${s.name}!`;
  $("greetingText").textContent = `Сегодня твоя собственная зимняя сказка.`;
  $("messageTitle").textContent = `С праздником, ${s.name}!`;
  $("messageBody").textContent = `Пусть 2027 год принесёт тебе много радости, ярких открытий, верных друзей и исполнения желаний. А ${s.petName} пусть найдёт под ёлкой самый вкусный подарок!`;
  const petAssets = {
    "🐱": ["pet-cat.webp", "Кошка"],
    "🐶": ["pet-dog.webp", "Собака"],
    "🐹": ["pet-hamster.webp", "Хомяк"],
    "🐰": ["pet-rabbit.webp", "Кролик"],
    "🦜": ["pet-parrot.webp", "Попугай"],
    "🐢": ["pet-turtle.webp", "Черепаха"],
    "🐴": ["pet-horse.webp", "Лошадь"],
    "🐾": ["pet-puppy.webp", "Питомец"]
  };
  const petAsset = petAssets[s.pet] || petAssets["🐾"];
  $("petImage").src = petAsset[0];
  $("petImage").alt = petAsset[1] + " в новогоднем шарфе";
  $("petLabel").textContent = s.petName;
  $("hatImage").src = `hat-${s.hat}.png`;
  $("hatImage").alt = `Выбрана ${s.hat} шапка`;
  const scene = $("scene");
  scene.classList.remove("st-realistic","st-3d","st-anime","st-clay","st-watercolor");
  scene.classList.add("st-" + s.style);
  const facePreview = $("facePhotoPreview");
  if (photoUrl) {
    facePreview.src = photoUrl;
    facePreview.hidden = false;
  } else {
    facePreview.removeAttribute("src");
    facePreview.hidden = true;
  }
  // Replay the scene animation without reloading the page.
  scene.animate([{opacity:.55,transform:"scale(.985)"},{opacity:1,transform:"scale(1)"}],{duration:650,easing:"ease-out"});
}
$("replayBtn").addEventListener("click", () => {
  renderStory();
  $("shareNote").textContent = "Твоя сказка начинается снова ✨";
  setTimeout(() => { $("shareNote").textContent = ""; }, 2600);
});
$("shareBtn").addEventListener("click", async () => {
  const s = currentStory;
  const shareData = {title:"Моя новогодняя сказка", text:`Я создал(а) свою новогоднюю сказку! С Новым годом, ${s.name}! ✨`, url:location.href.split("#")[0]};
  try {
    if (navigator.share) await navigator.share(shareData);
    else if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(shareData.url);
      $("shareNote").textContent = "Ссылка на сайт скопирована. Отправь её друзьям!";
    } else {
      $("shareNote").textContent = "Скопируй адрес сайта из адресной строки и отправь друзьям.";
    }
  } catch (err) {
    if (err.name !== "AbortError") $("shareNote").textContent = "Не получилось открыть меню отправки. Скопируй ссылку на сайт вручную.";
  }
});
window.addEventListener("beforeunload", () => { if (faceObjectUrl) URL.revokeObjectURL(faceObjectUrl); });


// User-provided Jingle Bells track. Playback starts only after a user tap.
const holidayMusic = new Audio("jingle-bells.mp3");
holidayMusic.loop = true;
holidayMusic.preload = "metadata";
holidayMusic.volume = 0.45;

async function toggleMusic() {
  const button = $("musicToggle");
  if (holidayMusic.paused) {
    try {
      await holidayMusic.play();
      button.textContent = "♫ Музыка: вкл.";
      button.setAttribute("aria-pressed", "true");
      button.setAttribute("aria-label", "Выключить новогоднюю музыку");
    } catch (error) {
      button.textContent = "Нажми ещё раз";
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-label", "Включить новогоднюю музыку");
    }
  } else {
    holidayMusic.pause();
    button.textContent = "♫ Музыка: выкл.";
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", "Включить новогоднюю музыку");
  }
}

$("musicToggle").addEventListener("click", toggleMusic);
