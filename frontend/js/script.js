/* =========================================
   NEUROSCAN AI - FASTAPI FRONTEND
========================================= */

// FastAPI backend
const API_URL = "http://127.0.0.1:8000";
const PREDICT_ENDPOINT = `${API_URL}/predict`;

const MAX_FILE_SIZE = 10 * 1024 * 1024;


// =========================================
// DOM ELEMENTS
// =========================================

const mriFile = document.getElementById("mriFile");
const dropzone = document.getElementById("dropzone");
const mriPreview = document.getElementById("mriPreview");
const previewPlaceholder = document.getElementById("previewPlaceholder");
const fileDetails = document.getElementById("fileDetails");
const uploadMessage = document.getElementById("uploadMessage");
const analyzeButton = document.getElementById("analyzeButton");
const removeImageButton = document.getElementById("removeImageButton");

const processingStatus = document.getElementById("processingStatus");
const progressFill = document.getElementById("progressFill");
const progressValue = document.getElementById("progressValue");

const predictedClass = document.getElementById("predictedClass");
const confidenceValue = document.getElementById("confidenceValue");
const originalImagePlaceholder = document.getElementById("originalImagePlaceholder");

const saveResultButton = document.getElementById("saveResultButton");
const downloadReportButton = document.getElementById("downloadReportButton");

const historyTableBody = document.getElementById("historyTableBody");
const historySearch = document.getElementById("historySearch");
const clearHistoryButton = document.getElementById("clearHistoryButton");

const totalAnalyses = document.getElementById("totalAnalyses");
const gliomaAnalyses = document.getElementById("gliomaAnalyses");
const meningiomaAnalyses = document.getElementById("meningiomaAnalyses");
const noTumorAnalyses = document.getElementById("noTumorAnalyses");
const pituitaryAnalyses = document.getElementById("pituitaryAnalyses");

const patientId = document.getElementById("patientId");
const patientAge = document.getElementById("patientAge");
const recentStudiesBody = document.getElementById("recentStudiesBody");

const scoreElements = {
    Glioma: {
        text: document.getElementById("gliomaScore"),
        bar: document.getElementById("gliomaBar")
    },

    Meningioma: {
        text: document.getElementById("meningiomaScore"),
        bar: document.getElementById("meningiomaBar")
    },

    NoTumor: {
        text: document.getElementById("noTumorScore"),
        bar: document.getElementById("noTumorBar")
    },

    Pituitary: {
        text: document.getElementById("pituitaryScore"),
        bar: document.getElementById("pituitaryBar")
    }
};


// =========================================
// STATE
// =========================================

let selectedFile = null;
let currentImageURL = null;
let currentResult = null;
let resultAlreadySaved = false;
let currentStudyId = null;

let analysisHistory = loadHistory();

let recentStudies = JSON.parse(
    localStorage.getItem("neuroscanStudies") || "[]"
);


// =========================================
// FILE UPLOAD
// =========================================

mriFile.addEventListener("change", () => {

    const file = mriFile.files[0];

    if (file) {
        handleFile(file);
    }

});


function handleFile(file) {

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];


    // Check file type
    if (!allowedTypes.includes(file.type)) {

        alert(
            "Format tidak didukung. Gunakan JPG, PNG, atau WEBP."
        );

        mriFile.value = "";

        return;
    }


    // Check file size
    if (file.size > MAX_FILE_SIZE) {

        alert(
            "Ukuran gambar maksimal adalah 10 MB."
        );

        mriFile.value = "";

        return;
    }


    clearCurrentImageURL();

    selectedFile = file;

    currentImageURL = URL.createObjectURL(file);


    // Preview image
    mriPreview.src = currentImageURL;

    mriPreview.style.display = "block";

    previewPlaceholder.style.display = "none";


    // File information
    const sizeInMB = (
        file.size / (1024 * 1024)
    ).toFixed(2);

    fileDetails.textContent =
        `Nama: ${file.name} | Ukuran: ${sizeInMB} MB`;


    uploadMessage.textContent =
        "Gambar berhasil dipilih dan siap dianalisis.";

    uploadMessage.style.color = "#269b72";


    analyzeButton.disabled = false;

    currentResult = null;

    resultAlreadySaved = false;

    saveResultButton.disabled = true;

    saveResultButton.textContent =
        "Simpan ke Riwayat";
}


function resetUpload() {

    clearCurrentImageURL();

    selectedFile = null;

    currentResult = null;

    currentStudyId = null;

    mriFile.value = "";


    mriPreview.removeAttribute("src");

    mriPreview.style.display = "none";

    previewPlaceholder.style.display = "grid";


    fileDetails.textContent =
        "Nama file dan ukuran akan muncul di sini.";


    uploadMessage.textContent =
        "Silakan pilih gambar MRI terlebih dahulu.";

    uploadMessage.style.color = "";


    analyzeButton.disabled = true;

    saveResultButton.disabled = true;

    saveResultButton.textContent =
        "Simpan ke Riwayat";

    resultAlreadySaved = false;
}


function clearCurrentImageURL() {

    if (currentImageURL) {

        URL.revokeObjectURL(currentImageURL);

        currentImageURL = null;
    }
}


removeImageButton.addEventListener(
    "click",
    resetUpload
);


// =========================================
// DRAG & DROP
// =========================================

[
    "dragenter",
    "dragover",
    "dragleave",
    "drop"
].forEach(eventName => {

    dropzone.addEventListener(
        eventName,
        event => {

            event.preventDefault();
            event.stopPropagation();

        }
    );

});


dropzone.addEventListener(
    "dragover",
    () => {

        dropzone.style.background = "#e8f7f5";
        dropzone.style.borderColor = "#159b91";

    }
);


dropzone.addEventListener(
    "dragleave",
    () => {

        dropzone.style.background = "";
        dropzone.style.borderColor = "";

    }
);


dropzone.addEventListener(
    "drop",
    event => {

        dropzone.style.background = "";
        dropzone.style.borderColor = "";

        const file =
            event.dataTransfer.files[0];

        if (file) {
            handleFile(file);
        }

    }
);


// =========================================
// ANALYSIS
// =========================================

analyzeButton.addEventListener(
    "click",
    async () => {

        const id =
            patientId.value.trim();

        const age =
            Number(patientAge.value);


        // Validate patient ID
        if (!id) {

            alert(
                "Silakan masukkan ID pasien."
            );

            patientId.focus();

            return;
        }


        // Validate age
        if (!age || age < 1 || age > 120) {

            alert(
                "Silakan masukkan usia pasien yang valid."
            );

            patientAge.focus();

            return;
        }


        // Validate image
        if (!selectedFile) {

            alert(
                "Silakan unggah gambar MRI terlebih dahulu."
            );

            return;
        }


        currentStudyId =
            `NS-${Date.now()}`;


        saveRecentStudy("Memproses");


        analyzeButton.disabled = true;

        saveResultButton.disabled = true;

        window.location.hash = "proses";


        try {

            // Send image to FastAPI
            const result =
                await predictWithFastAPI(selectedFile);


            // Make sure API returned response
            if (!result) {
                throw new Error(
                    "Respons API kosong."
                );
            }

            // Display result
            displayPredictionResult(result);


            // Save result
            saveAnalysisToHistory();


            // Update recent study
            updateRecentStudyStatus(
                currentStudyId,
                "Selesai"
            );


            analyzeButton.disabled = false;

            saveResultButton.disabled = false;

            window.location.hash = "hasil";


        } catch (error) {

            console.error(
                "Prediction error:",
                error
            );


            updateRecentStudyStatus(
                currentStudyId,
                "Gagal"
            );


            analyzeButton.disabled = false;

            window.location.hash = "analisis";


            alert(
                "Analisis gagal dijalankan. " +
                "Pastikan FastAPI aktif dan endpoint /predict tersedia.\n\n" +
                `Detail: ${error.message}`
            );
        }

    }
);


// =========================================
// FASTAPI REQUEST
// =========================================

async function predictWithFastAPI(file) {

    setProcessingProgress(
        10,
        "Mengunggah citra..."
    );


    const formData = new FormData();

    formData.append(
        "file",
        file
    );


    const progressSteps = [

        [
            25,
            "Memvalidasi format citra..."
        ],

        [
            50,
            "Menjalankan model klasifikasi..."
        ],

        [
            70,
            "Menganalisis citra..."
        ],

        [
            85,
            "Menyiapkan hasil analisis..."
        ]

    ];


    let stepIndex = 0;


    const progressTimer =
        setInterval(() => {

            if (
                stepIndex <
                progressSteps.length
            ) {

                setProcessingProgress(
                    progressSteps[stepIndex][0],
                    progressSteps[stepIndex][1]
                );

                stepIndex++;
            }

        }, 700);


    try {

        const response =
            await fetch(
                PREDICT_ENDPOINT,
                {
                    method: "POST",
                    body: formData
                }
            );


        if (!response.ok) {

            let detail =
                `HTTP ${response.status}`;


            try {

                const errorBody =
                    await response.json();

                detail =
                    errorBody.detail ||
                    detail;

            } catch (_) {}


            throw new Error(detail);
        }


        const result =
            await response.json();


        clearInterval(progressTimer);


        setProcessingProgress(
            100,
            "Analisis selesai."
        );


        return result;


    } catch (error) {

        clearInterval(progressTimer);

        throw error;
    }
}


// =========================================
// PROCESSING PROGRESS
// =========================================

function setProcessingProgress(
    value,
    status
) {

    progressFill.style.width =
        `${value}%`;

    progressValue.textContent =
        `${value}%`;

    processingStatus.textContent =
        status;
}


// =========================================
// PROBABILITY NORMALIZATION
// =========================================

function normalizeProbability(value) {

    const number = Number(value);


    if (!Number.isFinite(number)) {
        return 0;
    }


    return number > 1
        ? number / 100
        : Math.max(
            0,
            Math.min(1, number)
        );
}


// =========================================
// DISPLAY RESULT
// =========================================

function displayPredictionResult(result) {

    const classScores = result.scores || {};

    const classes = [
        "Glioma",
        "Meningioma",
        "NoTumor",
        "Pituitary"
    ];

    const normalizedScores = {};

    // =========================================
    // NORMALIZE SCORES
    // =========================================

    classes.forEach(className => {

        normalizedScores[className] =
            normalizeProbability(
                classScores[className] ?? 0
            );

    });


    // =========================================
    // CHECK VALID IMAGE
    // =========================================

    if (result.is_mri === false) {

        predictedClass.textContent = "Invalid Image";

        confidenceValue.textContent =
            `${(
                normalizeProbability(
                    result.mri_probability ?? result.confidence ?? 0
                ) * 100
            ).toFixed(1)}%`;

        // Kosongkan score bars
        classes.forEach(className => {

            const element =
                scoreElements[className];

            if (
                !element ||
                !element.text ||
                !element.bar
            ) {
                return;
            }

            element.text.textContent = "0.0%";
            element.bar.style.width = "0%";

        });


        // Tampilkan gambar asli
        originalImagePlaceholder.replaceChildren();

        if (currentImageURL) {

            const resultImage =
                document.createElement("img");

            resultImage.src =
                currentImageURL;

            resultImage.alt =
                "Gambar yang diunggah";

            resultImage.style.width =
                "100%";

            resultImage.style.height =
                "230px";

            resultImage.style.objectFit =
                "contain";

            resultImage.style.borderRadius =
                "12px";

            originalImagePlaceholder.appendChild(
                resultImage
            );

        }


        // Simpan hasil invalid
        currentResult = {
            fileName: selectedFile.name,

            predictedClass:
                "Invalid Image",

            confidence:
                normalizeProbability(
                    result.mri_probability ??
                    result.confidence ??
                    0
                ),

            scores: {},

            date:
                new Date().toLocaleString(
                    "id-ID"
                ),

            isDemo: false
        };

        resultAlreadySaved = false;

        saveResultButton.disabled = true;

        saveResultButton.textContent =
            "Simpan ke Riwayat";

        return;
    }


    // =========================================
    // GET PREDICTED CLASS
    // =========================================

    let predicted =
        result.predicted_class || "";

    predicted =
        normalizeClassName(predicted);


    // Fallback:
    // choose highest score

    if (
        !predicted ||
        !classes.includes(predicted)
    ) {

        predicted =
            classes.reduce(
                (best, current) =>

                    normalizedScores[current] >
                    normalizedScores[best]
                        ? current
                        : best,

                classes[0]
            );

    }


    // =========================================
    // CONFIDENCE
    // =========================================

    const confidence =
        normalizeProbability(
            result.confidence ??
            normalizedScores[predicted]
        );


    // =========================================
    // DISPLAY PREDICTION
    // =========================================

    predictedClass.textContent =
        formatClassName(predicted);

    confidenceValue.textContent =
        `${(confidence * 100).toFixed(1)}%`;


    // =========================================
    // DISPLAY CLASS SCORES
    // =========================================

    classes.forEach(className => {

        const element =
            scoreElements[className];

        if (
            !element ||
            !element.text ||
            !element.bar
        ) {
            return;
        }

        const percentage =
            normalizedScores[className] * 100;

        element.text.textContent =
            `${percentage.toFixed(1)}%`;

        element.bar.style.width =
            `${percentage}%`;

    });


    // =========================================
    // DISPLAY ORIGINAL IMAGE
    // =========================================

    originalImagePlaceholder.replaceChildren();

    if (currentImageURL) {

        const resultImage =
            document.createElement("img");

        resultImage.src =
            currentImageURL;

        resultImage.alt =
            "Citra MRI yang diunggah";

        resultImage.style.width =
            "100%";

        resultImage.style.height =
            "230px";

        resultImage.style.objectFit =
            "contain";

        resultImage.style.borderRadius =
            "12px";

        originalImagePlaceholder.appendChild(
            resultImage
        );

    }


    // =========================================
    // SAVE CURRENT RESULT
    // =========================================

    currentResult = {

        fileName:
            selectedFile.name,

        predictedClass:
            predicted,

        confidence:
            confidence,

        scores:
            normalizedScores,

        date:
            new Date().toLocaleString(
                "id-ID"
            ),

        isDemo:
            false

    };


    resultAlreadySaved = false;

    saveResultButton.textContent =
        "Simpan ke Riwayat";

}


// =========================================
// CLASS NAME
// =========================================

function normalizeClassName(value) {

    const cleaned =
        String(value || "")
            .replace(/\s+/g, "")
            .toLowerCase();


    const map = {

        glioma:
            "Glioma",

        meningioma:
            "Meningioma",

        notumor:
            "NoTumor",

        pituitary:
            "Pituitary"

    };


    return map[cleaned] || "";
}


function formatClassName(value) {

    return value === "NoTumor"
        ? "No Tumor"
        : value;
}


// =========================================
// HISTORY
// =========================================

function saveAnalysisToHistory() {

    if (
        !currentResult ||
        !currentStudyId ||
        resultAlreadySaved
    ) {
        return;
    }


    const record = {

        id:
            Date.now(),

        studyId:
            currentStudyId,

        patientId:
            patientId.value.trim(),

        patientAge:
            Number(patientAge.value),

        analysisType:
            "Complete",

        ...currentResult

    };


    analysisHistory.unshift(record);

    saveHistory();

    renderHistory();


    resultAlreadySaved = true;

    saveResultButton.disabled = true;

    saveResultButton.textContent =
        "Tersimpan di Riwayat";
}


saveResultButton.addEventListener(
    "click",
    () => {

        if (!currentResult) {

            alert(
                "Belum ada hasil yang dapat disimpan."
            );

            return;
        }


        if (resultAlreadySaved) {

            alert(
                "Hasil ini sudah disimpan."
            );

            return;
        }


        const record = {

            id:
                Date.now(),

            studyId:
                currentStudyId,

            patientId:
                patientId.value.trim(),

            patientAge:
                Number(patientAge.value),

            analysisType:
                "Complete",

            ...currentResult

        };


        analysisHistory.unshift(record);

        saveHistory();

        renderHistory();


        resultAlreadySaved = true;

        saveResultButton.disabled = true;

        saveResultButton.textContent =
            "Tersimpan di Riwayat";


        alert(
            "Hasil berhasil disimpan ke riwayat."
        );

    }
);


// =========================================
// HISTORY STORAGE
// =========================================

function loadHistory() {

    try {

        const savedData =
            localStorage.getItem(
                "neuroscanHistory"
            );


        return savedData
            ? JSON.parse(savedData)
            : [];


    } catch (error) {

        console.error(
            "Gagal membaca riwayat:",
            error
        );

        return [];
    }
}


function saveHistory() {

    try {

        localStorage.setItem(
            "neuroscanHistory",
            JSON.stringify(
                analysisHistory
            )
        );


    } catch (error) {

        console.error(
            "Gagal menyimpan riwayat:",
            error
        );


        alert(
            "Riwayat gagal disimpan. " +
            "Penyimpanan browser mungkin penuh."
        );
    }
}


// =========================================
// RENDER HISTORY
// =========================================

function renderHistory(
    searchTerm = ""
) {

    historyTableBody.replaceChildren();


    const term =
        searchTerm.toLowerCase();


    const filteredHistory =
        analysisHistory.filter(record =>

            String(
                record.fileName || ""
            )
                .toLowerCase()
                .includes(term)

        );


    if (
        filteredHistory.length === 0
    ) {

        const row =
            document.createElement("tr");


        const cell =
            document.createElement("td");


        cell.colSpan = 5;


        cell.textContent =
            analysisHistory.length === 0
                ? "Belum ada riwayat analisis."
                : "Riwayat tidak ditemukan.";


        row.appendChild(cell);

        historyTableBody.appendChild(row);


    } else {

        filteredHistory.forEach(record => {

            const row =
                document.createElement("tr");


            const fileCell =
                document.createElement("td");

            fileCell.textContent =
                record.fileName || "-";


            const dateCell =
                document.createElement("td");

            dateCell.textContent =
                record.date || "-";


            const resultCell =
                document.createElement("td");

            resultCell.textContent =
                formatClassName(
                    record.predictedClass
                );


            const confidenceCell =
                document.createElement("td");

            confidenceCell.textContent =
                `${(
                    normalizeProbability(
                        record.confidence
                    ) * 100
                ).toFixed(1)}%`;


            const actionCell =
                document.createElement("td");


            const deleteButton =
                document.createElement("button");


            deleteButton.textContent =
                "Hapus";


            deleteButton.className =
                "text-button";


            deleteButton.addEventListener(
                "click",
                () =>
                    deleteHistoryRecord(
                        record.id
                    )
            );


            actionCell.appendChild(
                deleteButton
            );


            row.append(
                fileCell,
                dateCell,
                resultCell,
                confidenceCell,
                actionCell
            );


            historyTableBody.appendChild(row);

        });

    }


    // Dashboard statistics
    totalAnalyses.textContent =
        analysisHistory.length;


    gliomaAnalyses.textContent =
        countCategory("Glioma");


    meningiomaAnalyses.textContent =
        countCategory("Meningioma");


    noTumorAnalyses.textContent =
        countCategory("NoTumor");


    pituitaryAnalyses.textContent =
        countCategory("Pituitary");
}


function countCategory(category) {

    return analysisHistory.filter(
        record =>
            normalizeClassName(
                record.predictedClass
            ) === category
    ).length;
}


function deleteHistoryRecord(id) {

    analysisHistory =
        analysisHistory.filter(
            record =>
                record.id !== id
        );


    saveHistory();

    renderHistory(
        historySearch.value
    );
}


historySearch.addEventListener(
    "input",
    () =>
        renderHistory(
            historySearch.value
        )
);


clearHistoryButton.addEventListener(
    "click",
    () => {

        if (
            analysisHistory.length === 0
        ) {
            return;
        }


        if (
            confirm(
                "Hapus semua riwayat analisis?"
            )
        ) {

            analysisHistory = [];

            saveHistory();

            renderHistory();

        }

    }
);


// =========================================
// RECENT STUDIES
// =========================================

function saveRecentStudy(status) {

    const study = {

        id:
            currentStudyId,

        patientId:
            patientId.value.trim(),

        analysisType:
            "MRI Brain",

        date:
            new Date().toLocaleString(
                "id-ID"
            ),

        status:
            status

    };


    recentStudies.unshift(study);


    recentStudies =
        recentStudies.slice(0, 10);


    saveRecentStudies();

    renderRecentStudies();
}


function updateRecentStudyStatus(
    studyId,
    status
) {

    const study =
        recentStudies.find(
            item =>
                item.id === studyId
        );


    if (!study) {
        return;
    }


    study.status = status;


    saveRecentStudies();

    renderRecentStudies();
}


function saveRecentStudies() {

    localStorage.setItem(
        "neuroscanStudies",
        JSON.stringify(
            recentStudies
        )
    );
}


function renderRecentStudies() {

    recentStudiesBody.replaceChildren();


    if (
        recentStudies.length === 0
    ) {

        const row =
            document.createElement("tr");


        const cell =
            document.createElement("td");


        cell.colSpan = 4;


        cell.textContent =
            "Belum ada pemeriksaan tersimpan.";


        row.appendChild(cell);

        recentStudiesBody.appendChild(row);

        return;
    }


    recentStudies.forEach(study => {

        const row =
            document.createElement("tr");


        const patientCell =
            document.createElement("td");

        patientCell.textContent =
            study.patientId || "-";


        const typeCell =
            document.createElement("td");

        typeCell.textContent =
            study.analysisType ||
            "MRI Brain";


        const dateCell =
            document.createElement("td");

        dateCell.textContent =
            study.date || "-";


        const statusCell =
            document.createElement("td");

        statusCell.textContent =
            study.status || "-";


        row.append(
            patientCell,
            typeCell,
            dateCell,
            statusCell
        );


        recentStudiesBody.appendChild(
            row
        );

    });
}


// =========================================
// REPORT
// =========================================

downloadReportButton.addEventListener(
    "click",
    () => {

        if (!currentResult) {

            alert(
                "Belum ada hasil analisis yang dapat diunduh."
            );

            return;
        }


        const result =
            currentResult;


        const lines = [

            "NEUROSCAN AI - RINGKASAN HASIL ANALISIS",

            "========================================",

            `ID Pasien: ${
                patientId.value.trim() || "-"
            }`,

            `Usia: ${
                patientAge.value || "-"
            }`,

            `Nama File: ${
                result.fileName
            }`,

            `Tanggal: ${
                result.date
            }`,

            "",

            `Prediksi: ${
                formatClassName(
                    result.predictedClass
                )
            }`,

            `Confidence: ${
                (
                    result.confidence * 100
                ).toFixed(1)
            }%`,

            "",

            "SKOR KLASIFIKASI:",

            `Glioma: ${
                (
                    result.scores.Glioma * 100
                ).toFixed(1)
            }%`,

            `Meningioma: ${
                (
                    result.scores.Meningioma * 100
                ).toFixed(1)
            }%`,

            `No Tumor: ${
                (
                    result.scores.NoTumor * 100
                ).toFixed(1)
            }%`,

            `Pituitary: ${
                (
                    result.scores.Pituitary * 100
                ).toFixed(1)
            }%`,

            "",

            "Catatan: Sistem ini merupakan prototipe pembelajaran dan bukan perangkat diagnosis medis."

        ];


        const blob =
            new Blob(
                [
                    lines.join("\n")
                ],
                {
                    type:
                        "text/plain;charset=utf-8"
                }
            );


        const url =
            URL.createObjectURL(blob);


        const link =
            document.createElement("a");


        link.href = url;


        link.download =
            `NeuroScan_${
                result.fileName.replace(
                    /\.[^/.]+$/,
                    ""
                )
            }_hasil.txt`;


        document.body.appendChild(link);

        link.click();

        link.remove();


        URL.revokeObjectURL(url);

    }
);


// =========================================
// INITIAL STATE
// =========================================

renderHistory();

renderRecentStudies();


console.log(
    "NeuroScan AI frontend loaded."
);


console.log(
    `FastAPI endpoint: ${PREDICT_ENDPOINT}`
);