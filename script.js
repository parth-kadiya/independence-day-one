// script.js

document.addEventListener("DOMContentLoaded", () => {
  // --- Element references ---
  const fileInput      = document.getElementById("file-input");
  const fileText       = document.querySelector(".file-text");
  const cropModal      = document.getElementById("crop-modal");
  const modalImage     = document.getElementById("modal-image-preview");
  const continueBtn    = document.getElementById("continue-btn");
  const closeBtn       = document.querySelector(".close-modal");
  const croppedPreview = document.getElementById("cropped-preview");
  const downloadBtn    = document.getElementById("download-btn");

  let cropper = null;
  let highResPhotoDataURL = null;

  // --- 1) User chooses file → open Cropper.js modal ---
  fileInput.addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;

    // Show truncated file name
    const name = file.name;
    fileText.textContent = (name.length > 20)
      ? name.slice(0,10) + "..." + name.slice(-7)
      : name;

    // Validate image type
    if (!/^image\/(jpe?g|png)$/.test(file.type)) {
      alert("Please select a JPG or PNG file.");
      fileInput.value = "";
      return;
    }

    // Read file into modalImage
    const reader = new FileReader();
    reader.onload = evt => {
      modalImage.src = evt.target.result;
      cropModal.style.display = "flex";

      // Initialize Cropper.js
      if (cropper) cropper.destroy();
      cropper = new Cropper(modalImage, {
        aspectRatio: 1,
        viewMode: 1,
        autoCropArea: 1,
        zoomable: true,
        background: false,
        movable: true
      });
    };
    reader.readAsDataURL(file);
  });

  // --- 2) Close modal without cropping ---
  closeBtn.addEventListener("click", () => {
    cropModal.style.display = "none";
    if (cropper) { cropper.destroy(); cropper = null; }
    fileInput.value = "";
    fileText.textContent = "No file chosen";
    const pctx = croppedPreview.getContext("2d");
    pctx.clearRect(0,0, croppedPreview.width, croppedPreview.height);
    croppedPreview.style.display = "none";
  });

  // --- 3) Save & Crop → show circular preview only ---
continueBtn.addEventListener("click", () => {
  if (!cropper) return;

  // ——— हाई-रेज़ कटिंग (example: 600×600) ———
  const highResCanvas = cropper.getCroppedCanvas({ width: 600, height: 600 });
  highResPhotoDataURL = highResCanvas.toDataURL("image/png");  // PNG is lossless

  // ——— प्रीव्यू के लिए 300→150 कटिंग+सर्कल (बिग प्रॉजेक्शन में बदलाव नहीं) ———
  const square = cropper.getCroppedCanvas({ width: 300, height: 300 });
  const circle = document.createElement("canvas");
  circle.width = circle.height = 300;
  const ctx = circle.getContext("2d");
  ctx.beginPath();
  ctx.arc(150,150,150, 0, Math.PI*2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(square, 0, 0);

  const pctx = croppedPreview.getContext("2d");
  pctx.clearRect(0,0,150,150);
  pctx.drawImage(circle, 0, 0, 150, 150);
  croppedPreview.style.display = "block";

  cropper.destroy();
  cropper = null;
  cropModal.style.display = "none";
});


  // --- 4) Download Certificate button → build & download ---
downloadBtn.addEventListener("click", () => {
  // अब preview के बजाय highResPhotoDataURL यूज़ करें
  if (!highResPhotoDataURL) {
    alert("Please crop your photo first.");
    return;
  }
  const nameValue = document.querySelector('input[name="name"]').value.trim();
  drawOnCertificate(highResPhotoDataURL, nameValue);
});


  // --- Helper: draws onto hidden certificate canvas & triggers download ---
  // now accepts two args: the image data, and the name string
function drawOnCertificate(croppedDataURL, rawName) {
  const certCanvas = document.getElementById("certificateCanvas");
  const certCtx    = certCanvas.getContext("2d");
  const bg = new Image();
  bg.src = "certificate_bg.png";
  bg.onload = () => {
    // 1) draw background
    certCtx.clearRect(0,0, certCanvas.width, certCanvas.height);
    certCtx.drawImage(bg, 0, 0, certCanvas.width, certCanvas.height);

    // 2) clip for circular photo
    const placement = { x: 620, y: 425, radius: 300 };
    certCtx.save();
    certCtx.beginPath();
    certCtx.arc(placement.x, placement.y, placement.radius, 0, Math.PI*2);
    certCtx.closePath();
    certCtx.clip();

    // 3) draw photo
    const img = new Image();
    img.src = croppedDataURL;
    img.onload = () => {
      certCtx.drawImage(
        img,
        placement.x - placement.radius,
        placement.y - placement.radius,
        placement.radius*2,
        placement.radius*2
      );
      certCtx.restore();

      // 4) draw the user's name
      // convert to all-caps:
      const userName = rawName.toUpperCase();
      // set font: Montserrat Classic, bold 30px
      certCtx.font      = "bold 70px 'Montserrat', sans-serif";
      certCtx.fillStyle = "#274245";
      certCtx.textAlign = "center";
      // nudge text down a bit:
      const nameX = 620;
      const nameY = 870;
      certCtx.fillText(userName, nameX, nameY);

      // 5) trigger download
      const link = document.createElement("a");
      link.download = "My_Certificate.png";
      link.href = certCanvas.toDataURL("image/png");
      link.click();
    };
  };
}

});
