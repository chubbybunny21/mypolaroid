document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('polaroid-canvas');
    const ctx = canvas.getContext('2d');
    
    // Wait for fonts to load without blocking the rest of the script
    document.fonts.ready.then(() => {
        renderCanvas();
    });
    
    // UI Elements
    const imageUpload = document.getElementById('image-upload');
    const fileNameDisplay = document.getElementById('file-name-display');
    const captionInput = document.getElementById('caption-input');
    const fontSelect = document.getElementById('font-select');
    const dateInput = document.getElementById('date-input');
    const zoomSlider = document.getElementById('zoom-slider');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const downloadBtn = document.getElementById('download-btn');

    // State
    let uploadedImage = null;
    let captionText = '';
    let fontStyle = 'Caveat';
    let dateText = '';
    let zoomLevel = 1;
    let currentFilter = 'none';

    // Canvas settings
    // 2x resolution for better quality
    const CANVAS_WIDTH = 700;
    const CANVAS_HEIGHT = 840;
    const PADDING_TOP_SIDES = 40;
    const PADDING_BOTTOM = 180;
    
    // The square area for the photo
    const PHOTO_SIZE = CANVAS_WIDTH - (PADDING_TOP_SIDES * 2);

    // Initialize Canvas Size
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;

    // Initial render
    renderCanvas();

    // --- Event Listeners ---

    imageUpload.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;

        fileNameDisplay.textContent = file.name;
        
        const reader = new FileReader();
        reader.onload = function(event) {
            const img = new Image();
            img.onload = function() {
                uploadedImage = img;
                zoomLevel = 1; // reset zoom
                zoomSlider.value = 1;
                downloadBtn.disabled = false;
                renderCanvas();
            }
            img.src = event.target.result;
        }
        reader.readAsDataURL(file);
    });

    captionInput.addEventListener('input', function(e) {
        captionText = e.target.value;
        renderCanvas();
    });

    fontSelect.addEventListener('change', function(e) {
        fontStyle = e.target.value;
        renderCanvas();
    });

    dateInput.addEventListener('change', function(e) {
        // format date optionally
        if (e.target.value) {
            const d = new Date(e.target.value);
            dateText = d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
        } else {
            dateText = '';
        }
        renderCanvas();
    });

    zoomSlider.addEventListener('input', function(e) {
        zoomLevel = parseFloat(e.target.value);
        renderCanvas();
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            // Update active state
            filterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            currentFilter = this.dataset.filter;
            renderCanvas();
        });
    });

    downloadBtn.addEventListener('click', function() {
        if (!uploadedImage) return;
        
        const dataURL = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = 'my-polaroid.png';
        link.href = dataURL;
        link.click();
    });


    // --- Core Rendering Logic ---
    
    function renderCanvas() {
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 1. Draw Polaroid Base (White Background)
        ctx.fillStyle = '#f8f8f8'; // slightly off-white for realism
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Add subtle shadow to inner photo area frame
        ctx.shadowColor = 'rgba(0,0,0,0.1)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 4;
        
        // Draw the inner dark placeholder (where photo goes)
        ctx.fillStyle = '#222';
        ctx.fillRect(PADDING_TOP_SIDES, PADDING_TOP_SIDES, PHOTO_SIZE, PHOTO_SIZE);
        
        // Reset shadow
        ctx.shadowColor = 'transparent';

        // 2. Draw Image if available
        if (uploadedImage) {
            drawPhoto();
        }

        // 3. Draw Text
        drawText();
        
        // 4. Draw Date
        drawDate();
        
        // Optional: Draw subtle noise/texture over the frame
        drawTexture();
    }

    function drawPhoto() {
        // Save state to clip the image to the square
        ctx.save();
        
        // Create clipping path for the photo area
        ctx.beginPath();
        ctx.rect(PADDING_TOP_SIDES, PADDING_TOP_SIDES, PHOTO_SIZE, PHOTO_SIZE);
        ctx.clip();

        // Apply filter
        if (currentFilter === 'grayscale') {
            ctx.filter = 'grayscale(100%) contrast(120%)';
        } else if (currentFilter === 'sepia') {
            ctx.filter = 'sepia(80%) contrast(110%) saturate(120%) brightness(90%)';
        } else {
            ctx.filter = 'none';
        }

        // Calculate dimensions to cover the square
        const imgRatio = uploadedImage.width / uploadedImage.height;
        let drawWidth, drawHeight;

        if (imgRatio > 1) {
            // Landscape
            drawHeight = PHOTO_SIZE;
            drawWidth = PHOTO_SIZE * imgRatio;
        } else {
            // Portrait or Square
            drawWidth = PHOTO_SIZE;
            drawHeight = PHOTO_SIZE / imgRatio;
        }

        // Apply Zoom
        drawWidth *= zoomLevel;
        drawHeight *= zoomLevel;

        // Center the image
        const x = PADDING_TOP_SIDES + (PHOTO_SIZE - drawWidth) / 2;
        const y = PADDING_TOP_SIDES + (PHOTO_SIZE - drawHeight) / 2;

        ctx.drawImage(uploadedImage, x, y, drawWidth, drawHeight);

        // Restore context (removes clip and filter)
        ctx.restore();
    }

    function drawText() {
        if (!captionText) return;

        ctx.fillStyle = '#111'; // Dark ink color
        ctx.font = `60px "${fontStyle}", cursive`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Position text centered in the bottom padding area
        const textX = canvas.width / 2;
        const textY = PADDING_TOP_SIDES + PHOTO_SIZE + (PADDING_BOTTOM / 2);

        // Optional slight rotation for handwritten feel
        ctx.save();
        ctx.translate(textX, textY);
        ctx.rotate(-0.02); // tiny rotation
        ctx.fillText(captionText, 0, 0);
        ctx.restore();
    }

    function drawDate() {
        if (!dateText) return;

        ctx.fillStyle = '#444'; // Slightly lighter ink
        ctx.font = `30px "${fontStyle}", cursive`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        
        // Bottom right corner
        const dateX = canvas.width - PADDING_TOP_SIDES;
        const dateY = canvas.height - 20;

        ctx.save();
        ctx.translate(dateX, dateY);
        ctx.rotate(-0.01); 
        ctx.fillText(dateText, 0, 0);
        ctx.restore();
    }
    
    function drawTexture() {
        // Add a very subtle gradient overlay to make the polaroid paper look less perfectly flat
        const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        grad.addColorStop(0, 'rgba(255,255,255,0.2)');
        grad.addColorStop(0.5, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.03)');
        
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
});
