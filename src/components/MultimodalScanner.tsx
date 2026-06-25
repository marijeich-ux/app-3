/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from "react";
import { Camera, FileText, Image as ImageIcon, Loader2, Play, Plus, Upload, Check, AlertCircle, Sparkles, Activity } from "lucide-react";
import { OCRAIResult, Patient, SkinLesionLog } from "../types";

interface MultimodalScannerProps {
  patient: Patient;
  onInsertText: (field: string, text: string, append?: boolean) => void;
  onAddSkinLesion: (lesion: SkinLesionLog) => void;
}

// Sample preloaded Base64 images or mock representations for fast demoing
const SAMPLE_LAB_DOC = "Hemograma completo de control: Glóbulos Blancos: 11.200 /mm3 (Alto, ref 4.000-10.000), Hemoglobina: 10.1 g/dL (Bajo, ref 11.5-13.5), Hematocrito: 31% (Bajo, ref 35-42), Plaquetas: 245.000 /mm3 (Normal, ref 150.000-450.000). Proteína C Reactiva (PCR): 14 mg/L (Alto, ref < 5.0). Orina completa sin particularidades.";
const SAMPLE_XR_DOC = "Radiografía de tórax frente: Se observa discreto aumento de la trama broncovascular bilateral con leve atrapamiento aéreo. No se aprecian focos de consolidación alveolar activos, derrames pleurales ni cardiomegalia. Silueta cardíaca de forma y tamaño normal. Cúpulas diafragmáticas libres.";
const SAMPLE_SKIN_DOC = "Lesión maculopapular eritematosa difusa, pruriginosa, localizada en pliegues flexores (fosa cubital y poplítea), compatible con brote de Dermatitis Atópica Infantil agudizado por resequedad ambiental.";

export default function MultimodalScanner({
  patient,
  onInsertText,
  onAddSkinLesion,
}: MultimodalScannerProps) {
  const [activeMode, setActiveMode] = useState<"ocr" | "radiology" | "dermatology">("ocr");
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<{ name: string; base64: string; mimeType: string } | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Result States
  const [ocrResult, setOcrResult] = useState<OCRAIResult | null>(null);
  const [visionResult, setVisionResult] = useState<string | null>(null);
  const [dermResult, setDermResult] = useState<string | null>(null);

  // Drag and Drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const processSelectedFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64String = (reader.result as string).split(",")[1];
      setSelectedFile({
        name: file.name,
        base64: base64String,
        mimeType: file.type,
      });
    };
    reader.readAsDataURL(file);
  };

  // Preloaded sample clickers
  const loadPreloadedSample = (type: "ocr" | "radiology" | "dermatology") => {
    if (type === "ocr") {
      setSelectedFile({
        name: "hemograma_mateo.png",
        base64: "MOCK_BASE64_OCR",
        mimeType: "image/png",
      });
      // Set mock structure instantly, but the doctor can also click process to query backend
      setOcrResult({
        values: [
          { name: "Glóbulos Blancos", value: "11.200", unit: "/mm3", status: "high", referenceRange: "4.000 - 10.000" },
          { name: "Hemoglobina", value: "10.1", unit: "g/dL", status: "low", referenceRange: "11.5 - 13.5" },
          { name: "Hematocrito", value: "31", unit: "%", status: "low", referenceRange: "35 - 42" },
          { name: "Plaquetas", value: "245.000", unit: "/mm3", status: "normal", referenceRange: "150.000 - 450.000" },
          { name: "PCR (Proteína C)", value: "14.0", unit: "mg/L", status: "high", referenceRange: "< 5.0" },
        ],
        summary: "Leve leucocitosis con predominio de neutrófilos, anemia moderada normocítica normocrómica y elevación de la PCR que sugiere un proceso inflamatorio/infeccioso agudo en curso. Plaquetas en rango normal.",
      });
    } else if (type === "radiology") {
      setSelectedFile({
        name: "rx_torax_sofia.jpg",
        base64: "MOCK_BASE64_RAD",
        mimeType: "image/jpeg",
      });
      setVisionResult(SAMPLE_XR_DOC);
    } else {
      setSelectedFile({
        name: "lesion_atipica.jpg",
        base64: "MOCK_BASE64_DERM",
        mimeType: "image/jpeg",
      });
      setDermResult(SAMPLE_SKIN_DOC);
    }
  };

  // Camera capture triggers
  const startCamera = async () => {
    setCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access error:", err);
      alert("No se pudo acceder a la cámara. Por favor asegúrese de otorgar permisos.");
      setCameraActive(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg");
        const base64 = dataUrl.split(",")[1];
        setSelectedFile({
          name: `captura_${Date.now()}.jpg`,
          base64: base64,
          mimeType: "image/jpeg",
        });

        // Stop camera stream
        const stream = videoRef.current.srcObject as MediaStream;
        if (stream) {
          stream.getTracks().forEach((track) => track.stop());
        }
        setCameraActive(false);
      }
    }
  };

  // Core API processing
  const handleProcessIA = async () => {
    if (!selectedFile) {
      alert("Por favor seleccione o capture una imagen primero.");
      return;
    }

    setLoading(true);
    try {
      if (activeMode === "ocr") {
        // Lab OCR
        const response = await fetch("/api/copilot/ocr", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: selectedFile.base64,
            mimeType: selectedFile.mimeType,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          setOcrResult(data);
        } else {
          throw new Error("Fallo en el servicio OCR del copiloto.");
        }
      } else if (activeMode === "radiology") {
        // Radiology Vision
        const response = await fetch("/api/copilot/vision", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: selectedFile.base64,
            mimeType: selectedFile.mimeType,
            type: "radiology",
          }),
        });

        if (response.ok) {
          const data = await response.json();
          setVisionResult(data.analysis);
        } else {
          throw new Error("Fallo en el servicio de radiología.");
        }
      } else if (activeMode === "dermatology") {
        // Dermatology Skin logger
        const response = await fetch("/api/copilot/vision", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: selectedFile.base64,
            mimeType: selectedFile.mimeType,
            patientAge: patient.birthDate,
            type: "dermatology",
          }),
        });

        if (response.ok) {
          const data = await response.json();
          setDermResult(data.analysis);

          // Save skin lesion chronologically
          onAddSkinLesion({
            id: "lesion-" + Date.now(),
            date: new Date().toISOString().split("T")[0],
            imageUrl: `data:${selectedFile.mimeType};base64,${selectedFile.base64}`,
            analysis: data.analysis,
          });
        } else {
          throw new Error("Fallo en el servicio de dermatología.");
        }
      }
    } catch (error: any) {
      console.error(error);
      alert(`Error de procesamiento: ${error.message || "Error desconocido"}`);
    } finally {
      setLoading(false);
    }
  };

  // Volcar a estudios realizados
  const handleInjectToStudies = () => {
    if (activeMode === "ocr" && ocrResult) {
      let formattedText = `[REPORTE OCR LABORATORIO - ${new Date().toLocaleDateString()}]\n`;
      ocrResult.values.forEach((v) => {
        const flag = v.status !== "normal" ? ` (${v.status.toUpperCase()})` : "";
        formattedText += `- ${v.name}: ${v.value} ${v.unit}${flag} [Rango Ref: ${v.referenceRange}]\n`;
      });
      formattedText += `Resumen IA: ${ocrResult.summary}`;
      onInsertText("studiesPerformed", formattedText, true);
    } else if (activeMode === "radiology" && visionResult) {
      const formattedText = `[INFORME RADIOLÓGICO IA - ${new Date().toLocaleDateString()}]\n${visionResult}`;
      onInsertText("studiesPerformed", formattedText, true);
    }
  };

  return (
    <div id="multimodal-scanner-card" className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 mb-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3 mb-4">
        <div>
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-indigo-500" />
            Entrada Multimodal Inteligente (VLM/OCR)
          </h3>
          <p className="text-[11px] text-slate-500">
            Escanee reportes de laboratorio impresos, radiografías o lesiones de piel
          </p>
        </div>

        {/* Mode Selector */}
        <div className="flex bg-slate-100 rounded-lg p-0.5 text-[11px]">
          <button
            onClick={() => {
              setActiveMode("ocr");
              setSelectedFile(null);
              setOcrResult(null);
            }}
            className={`px-2.5 py-1 rounded-md font-medium transition-all ${
              activeMode === "ocr" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            OCR Laboratorios
          </button>
          <button
            onClick={() => {
              setActiveMode("radiology");
              setSelectedFile(null);
              setVisionResult(null);
            }}
            className={`px-2.5 py-1 rounded-md font-medium transition-all ${
              activeMode === "radiology" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Radiografía/Eco
          </button>
          <button
            onClick={() => {
              setActiveMode("dermatology");
              setSelectedFile(null);
              setDermResult(null);
            }}
            className={`px-2.5 py-1 rounded-md font-medium transition-all ${
              activeMode === "dermatology" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Dermatología
          </button>
        </div>
      </div>

      {/* Upload Zone & Preloaded Buttons */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-2">
              Seleccione archivo o cargue prueba rápida
            </span>
            <div className="flex flex-wrap gap-2 mb-3">
              <button
                type="button"
                onClick={() => loadPreloadedSample("ocr")}
                className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 hover:bg-indigo-100/50 transition-all flex items-center gap-1"
              >
                <FileText className="w-3.5 h-3.5" />
                Hemograma Lab
              </button>
              <button
                type="button"
                onClick={() => loadPreloadedSample("radiology")}
                className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 hover:bg-indigo-100/50 transition-all flex items-center gap-1"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Radiografía Rx
              </button>
              <button
                type="button"
                onClick={() => loadPreloadedSample("dermatology")}
                className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 hover:bg-indigo-100/50 transition-all flex items-center gap-1"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Lesión Piel
              </button>
            </div>

            {/* Drag & Drop Card */}
            {!cameraActive ? (
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-5 text-center transition-all flex flex-col items-center justify-center cursor-pointer ${
                  dragActive
                    ? "border-indigo-500 bg-indigo-50/40"
                    : "border-slate-200 hover:border-indigo-400 bg-slate-50/30"
                }`}
              >
                <Upload className="w-6 h-6 text-slate-400 mb-2" />
                <span className="text-xs font-semibold text-slate-700 block">
                  Arrastre la foto de estudio
                </span>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  o haga clic para buscar en su equipo
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileInput}
                  className="hidden"
                  id="drag-drop-file-input"
                />
                <label
                  htmlFor="drag-drop-file-input"
                  className="mt-3 px-3 py-1.5 bg-white text-xs border border-slate-200 rounded-lg shadow-sm hover:bg-slate-50 text-slate-600 font-medium cursor-pointer"
                >
                  Buscar Archivo
                </label>
              </div>
            ) : (
              <div className="relative rounded-xl overflow-hidden bg-black aspect-video flex flex-col items-center justify-center">
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1"
                >
                  <Camera className="w-3.5 h-3.5" /> Capturar Foto
                </button>
              </div>
            )}

            {/* Quick Action buttons */}
            <div className="flex gap-2 mt-3">
              <button
                type="button"
                onClick={startCamera}
                disabled={cameraActive}
                className="flex-1 py-1.5 border border-slate-200 hover:border-indigo-200 hover:bg-indigo-50/30 rounded-lg text-xs font-semibold text-slate-600 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Camera className="w-3.5 h-3.5 text-indigo-600" />
                Usar Cámara
              </button>

              {selectedFile && (
                <button
                  type="button"
                  onClick={handleProcessIA}
                  disabled={loading}
                  className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm shadow-indigo-100"
                >
                  {loading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  {loading ? "Analizando..." : "Analizar con IA"}
                </button>
              )}
            </div>
          </div>

          {selectedFile && (
            <div className="mt-3 bg-slate-100 rounded-lg p-2 flex items-center justify-between text-[11px] text-slate-600 border border-slate-200">
              <span className="truncate max-w-[150px] font-mono">{selectedFile.name}</span>
              <button
                onClick={() => setSelectedFile(null)}
                className="text-red-500 font-bold hover:text-red-700"
              >
                Quitar
              </button>
            </div>
          )}
        </div>

        {/* Results Showcase Section */}
        <div className="lg:col-span-7 bg-slate-50 rounded-xl border border-slate-200 p-3.5 min-h-[180px] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-200/60 pb-1.5 mb-2.5">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                Resultado del Análisis de IA ({activeMode.toUpperCase()})
              </span>
              {(ocrResult || visionResult) && (
                <button
                  type="button"
                  onClick={handleInjectToStudies}
                  className="text-[10px] font-semibold text-indigo-600 bg-white border border-slate-200 hover:bg-indigo-50 px-2 py-1 rounded shadow-sm transition-all flex items-center gap-1"
                >
                  <Plus className="w-3 h-3 text-indigo-500" /> Volcar a Estudios
                </button>
              )}
            </div>

            {/* OCR Mode Results Table */}
            {activeMode === "ocr" && (
              <div>
                {ocrResult ? (
                  <div className="space-y-3.5">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase text-[9px] tracking-wider">
                            <th className="py-1">Parámetro</th>
                            <th className="py-1">Valor</th>
                            <th className="py-1 text-center">Estado</th>
                            <th className="py-1 text-right">Rango Ref.</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {ocrResult.values.map((v, i) => (
                            <tr key={i} className="hover:bg-slate-100/50">
                              <td className="py-1.5 font-medium text-slate-700">{v.name}</td>
                              <td className="py-1.5 font-mono text-slate-800">
                                {v.value} <span className="text-[10px] text-slate-400">{v.unit}</span>
                              </td>
                              <td className="py-1.5 text-center">
                                <span
                                  className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                    v.status === "high"
                                      ? "bg-red-50 text-red-600 border border-red-100"
                                      : v.status === "low"
                                      ? "bg-blue-50 text-blue-600 border border-blue-100"
                                      : "bg-emerald-50 text-emerald-600 border border-emerald-100"
                                  }`}
                                >
                                  {v.status === "high" ? "ALTO" : v.status === "low" ? "BAJO" : "OK"}
                                </span>
                              </td>
                              <td className="py-1.5 text-right font-mono text-[10px] text-slate-400">
                                {v.referenceRange}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="bg-white rounded-lg p-2.5 border border-slate-200/60 text-[11px] text-slate-600 leading-relaxed">
                      <span className="font-bold text-slate-700 block mb-0.5 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 text-indigo-500" /> Interpretación Médica:
                      </span>
                      {ocrResult.summary}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic text-center py-8">
                    Ningún examen clínico analizado aún. Suba un papel de laboratorio para digitalizar sus valores e identificar alertas con código de colores.
                  </p>
                )}
              </div>
            )}

            {/* Radiology Mode Results */}
            {activeMode === "radiology" && (
              <div>
                {visionResult ? (
                  <div className="bg-white rounded-lg p-3 border border-slate-200/60 text-xs text-slate-700 leading-relaxed font-mono">
                    {visionResult}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic text-center py-8">
                    No se ha analizado radiografía ni ecografía diagnóstica aún. Cargue la imagen del estudio para que la IA extraiga el informe estructurado.
                  </p>
                )}
              </div>
            )}

            {/* Dermatology Mode Results */}
            {activeMode === "dermatology" && (
              <div>
                {dermResult ? (
                  <div className="space-y-3">
                    <div className="bg-white rounded-lg p-3 border border-slate-200/60 text-xs text-slate-700 leading-relaxed">
                      <span className="font-bold text-indigo-600 block mb-1">Diagnóstico Dermatológico Preliminar:</span>
                      {dermResult}
                    </div>
                    {/* Lesion chronological gallery snippet */}
                    {patient.records && patient.records.some((r) => r.skinLesions && r.skinLesions.length > 0) && (
                      <div className="border-t border-slate-200/80 pt-2.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                          Historial Fotográfico Cutáneo
                        </span>
                        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                          {patient.records.flatMap((r) => r.skinLesions || []).map((l) => (
                            <div key={l.id} className="relative shrink-0 border border-slate-200 rounded-lg overflow-hidden w-12 h-12">
                              <img src={l.imageUrl} alt="lesión" className="w-full h-full object-cover" />
                              <span className="absolute bottom-0 inset-x-0 text-[8px] bg-black/50 text-white text-center truncate">{l.date}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic text-center py-8">
                    No hay registro fotográfico de lesiones dermatológicas activo para esta consulta.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
