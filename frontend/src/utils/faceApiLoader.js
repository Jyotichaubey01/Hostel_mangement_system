import * as faceapi from "@vladmandic/face-api";

let modelsLoadedPromise = null;

export const loadFaceModels = () => {
    if (!modelsLoadedPromise) {
        modelsLoadedPromise = Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri("/models"),
            faceapi.nets.faceLandmark68Net.loadFromUri("/models"),
            faceapi.nets.faceRecognitionNet.loadFromUri("/models")
        ]);
    }
    return modelsLoadedPromise;
};

export const detectSingleFace = async (videoElement) => {
    if (!videoElement || videoElement.readyState < 2) {
        return { count: 0, error: "Camera stream is not ready yet." };
    }

    const detections = await faceapi
        .detectAllFaces(videoElement, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withFaceDescriptors();

    if (detections.length === 0) {
        return { count: 0, error: "No face detected. Please face the camera in good lighting." };
    }

    if (detections.length > 1) {
        return { count: detections.length, error: `Multiple faces detected (${detections.length}). Only one person may be in frame.` };
    }

    const det = detections[0];
    return {
        count: 1,
        descriptor: Array.from(det.descriptor),
        box: det.detection.box,
        score: det.detection.score
    };
};
