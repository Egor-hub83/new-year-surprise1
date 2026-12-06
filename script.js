const $ = (id) => document.getElementById(id);
const intro = $("intro"), formSection = $("formSection"), resultSection = $("resultSection");
let photoUrl = null;
let currentStory = null;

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
$("facePhoto").addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) { $("fileHint").textContent = "Лицо появится на персонаже; фото останется на устройстве"; return; }
  if (!["image/jpeg","image/png","image/webp"].includes(file.type)) {
    event.target.value = ""; $("fileHint").textContent = "Выбери JPG, PNG или WebP"; return;
  }
  if (file.size > 5 * 1024 * 1024) {
    event.target.value = ""; $("fileHint").textContent = "Файл должен быть меньше 5 МБ"; return;
  }
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = URL.createObjectURL(file);
  $("fileHint").textContent = file.name + " · фото останется на этом устройстве";
});

$("storyForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  currentStory = {
    name: String(data.get("personName") || "").trim(),
    petName: String(data.get("petName") || "").trim(),
    pet: String(data.get("petType") || "🐾"),
    color: String(data.get("hatColor") || "#e85d75"),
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
  $("hat").style.setProperty("--hat-color", s.color);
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
window.addEventListener("beforeunload", () => { if (photoUrl) URL.revokeObjectURL(photoUrl); });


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
