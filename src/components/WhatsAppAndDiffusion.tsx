/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Send, Sparkles, MessageSquare, Megaphone, Share2, Clipboard, Check, Calendar, Loader2, RefreshCw } from "lucide-react";
import { Patient } from "../types";

interface WhatsAppAndDiffusionProps {
  patient: Patient;
  prescriptions: string;
  diagnosis: string;
}

interface DiffusionResult {
  whatsappStatus: string;
  socialPost: string;
  radioScript: string;
}

export default function WhatsAppAndDiffusion({
  patient,
  prescriptions,
  diagnosis,
}: WhatsAppAndDiffusionProps) {
  const [activeTab, setActiveTab] = useState<"whatsapp" | "diffusion">("whatsapp");
  const [whatsappDraft, setWhatsappDraft] = useState("");
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);

  // Diffusion generator states
  const [diffusionTopic, setDiffusionTopic] = useState("");
  const [diffusionContext, setDiffusionContext] = useState("");
  const [diffusionResult, setDiffusionResult] = useState<DiffusionResult | null>(null);
  const [loadingDiffusion, setLoadingDiffusion] = useState(false);

  // Automatically fetch/update WhatsApp draft when prescriptions or diagnosis changes
  useEffect(() => {
    if (prescriptions || diagnosis) {
      generateWhatsAppDraft();
    }
  }, [patient.id, prescriptions, diagnosis]);

  const generateWhatsAppDraft = async () => {
    setLoadingDraft(true);
    try {
      const response = await fetch("/api/copilot/draft-whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: patient.name,
          parentName: patient.parentName || "Familiar",
          prescriptions: prescriptions || "Indicaciones generales de cuidado, reposo e hidratación abundante.",
          diagnosis: diagnosis || "Evaluación de control de rutina",
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setWhatsappDraft(data.message || "");
      }
    } catch (e) {
      console.error("Error creating whatsapp draft:", e);
    } finally {
      setLoadingDraft(false);
    }
  };

  const handleSendWhatsApp = () => {
    // Sanitize phone number (remove non-digits or spaces, but keep the + if exists)
    const sanitizedPhone = patient.phone.replace(/[^0-9+]/g, "");
    const encodedText = encodeURIComponent(whatsappDraft);
    const waUrl = `https://api.whatsapp.com/send?phone=${sanitizedPhone}&text=${encodedText}`;
    window.open(waUrl, "_blank");
  };

  const handleCopyDraft = () => {
    navigator.clipboard.writeText(whatsappDraft);
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 2000);
  };

  const handleGenerateDiffusion = async () => {
    if (!diffusionTopic) {
      alert("Por favor ingrese un tema de difusión o pautas de salud (ej: Prevención de Bronquiolitis).");
      return;
    }

    setLoadingDiffusion(true);
    try {
      const response = await fetch("/api/copilot/diffusion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symptomSummary: diffusionTopic,
          contextInfo: diffusionContext || "Temporada del año actual",
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setDiffusionResult(data);
      } else {
        alert("Fallo al generar contenidos preventivos.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingDiffusion(false);
    }
  };

  const handleLoadTopicSample = (topic: string, context: string) => {
    setDiffusionTopic(topic);
    setDiffusionContext(context);
  };

  return (
    <div id="whatsapp-diffusion-container" className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 mb-4">
      {/* Tab Selectors */}
      <div className="flex border-b border-slate-100 pb-3 mb-4 items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4 text-indigo-500" />
            Salidas de Comunicación Médica
          </h3>
          <p className="text-[11px] text-slate-500">Automatice el contacto con los padres o difunda pautas de salud</p>
        </div>

        <div className="flex bg-slate-100 rounded-lg p-0.5 text-xs">
          <button
            onClick={() => setActiveTab("whatsapp")}
            className={`px-3 py-1.5 rounded-md font-medium transition-all flex items-center gap-1 ${
              activeTab === "whatsapp" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            WhatsApp al Familiar
          </button>
          <button
            onClick={() => setActiveTab("diffusion")}
            className={`px-3 py-1.5 rounded-md font-medium transition-all flex items-center gap-1 ${
              activeTab === "diffusion" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            Campaña de Difusión
          </button>
        </div>
      </div>

      {activeTab === "whatsapp" && (
        <div className="space-y-4">
          <div className="bg-indigo-50/50 rounded-lg p-3 border border-indigo-100/60 text-xs flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Destinatario del Mensaje</span>
              <span className="font-bold text-slate-800">
                {patient.parentName || `${patient.name} ${patient.lastName}`}
              </span>
              <span className="text-slate-400 block font-mono text-[10px]">{patient.phone}</span>
            </div>
            <button
              onClick={generateWhatsAppDraft}
              disabled={loadingDraft}
              className="p-1.5 bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-indigo-600 rounded-lg transition-colors"
              title="Volver a generar borrador"
            >
              {loadingDraft ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            </button>
          </div>

          <div className="relative">
            <textarea
              value={whatsappDraft}
              onChange={(e) => setWhatsappDraft(e.target.value)}
              rows={8}
              placeholder="El borrador de indicaciones para WhatsApp se generará de manera automática según las prescripciones y diagnóstico ingresados..."
              className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed font-sans resize-y"
            />
            {loadingDraft && (
              <div className="absolute inset-0 bg-slate-50/80 rounded-lg flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                <span className="text-xs text-slate-500 font-semibold">Generando borrador médico empático...</span>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-1">
            <button
              onClick={handleCopyDraft}
              disabled={!whatsappDraft}
              className="px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              {copiedDraft ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Clipboard className="w-3.5 h-3.5" />}
              {copiedDraft ? "Copiado" : "Copiar Borrador"}
            </button>

            <button
              onClick={handleSendWhatsApp}
              disabled={!whatsappDraft}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm shadow-emerald-100"
            >
              <Send className="w-3.5 h-3.5" /> Enviar por WhatsApp Web
            </button>
          </div>
        </div>
      )}

      {activeTab === "diffusion" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Tema de Salud / Casuística del Día
              </label>
              <input
                type="text"
                value={diffusionTopic}
                onChange={(e) => setDiffusionTopic(e.target.value)}
                placeholder="ej. Brote de Bronquiolitis infantil en invierno, golpe de calor..."
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-slate-50/30"
              />
              <div className="flex gap-1.5 mt-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleLoadTopicSample("Prevención de Bronquiolitis", "Días fríos de alta demanda en guardia")}
                  className="px-2 py-0.5 text-[10px] text-indigo-700 bg-indigo-50 hover:bg-indigo-100/70 border border-indigo-100 rounded-md"
                >
                  Bronquiolitis
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadTopicSample("Cuidado ante Golpes de Calor", "Verano, temperaturas sobre los 36°C")}
                  className="px-2 py-0.5 text-[10px] text-indigo-700 bg-indigo-50 hover:bg-indigo-100/70 border border-indigo-100 rounded-md"
                >
                  Golpe de Calor
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadTopicSample("Importancia de la Vacunación Escolar", "Inicio del período lectivo de clases")}
                  className="px-2 py-0.5 text-[10px] text-indigo-700 bg-indigo-50 hover:bg-indigo-100/70 border border-indigo-100 rounded-md"
                >
                  Vacunas Escolares
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Contexto Adicional / Época
              </label>
              <input
                type="text"
                value={diffusionContext}
                onChange={(e) => setDiffusionContext(e.target.value)}
                placeholder="ej. Invierno húmedo, consejos para guarderías, pautas familiares..."
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-slate-50/30"
              />
              <button
                type="button"
                onClick={handleGenerateDiffusion}
                disabled={loadingDiffusion || !diffusionTopic}
                className="w-full mt-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg shadow-sm flex items-center justify-center gap-1.5 transition-all"
              >
                {loadingDiffusion ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {loadingDiffusion ? "Redactando Campaña..." : "Generar Difusión con IA"}
              </button>
            </div>
          </div>

          {/* Diffusion Result Areas */}
          {diffusionResult ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 border-t border-slate-100 pt-4 mt-2">
              <div className="bg-indigo-50/40 border border-indigo-100/60 rounded-xl p-3 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block mb-1">
                    📱 Estado de WhatsApp
                  </span>
                  <p className="text-[11px] text-slate-600 leading-relaxed font-sans whitespace-pre-line">
                    {diffusionResult.whatsappStatus}
                  </p>
                </div>
                <button
                  onClick={() => navigator.clipboard.writeText(diffusionResult.whatsappStatus)}
                  className="mt-3 w-full py-1 bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded text-[10px] font-bold transition-all"
                >
                  Copiar Estado
                </button>
              </div>

              <div className="bg-purple-50/40 border border-purple-100/60 rounded-xl p-3 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider block mb-1">
                    📸 Post de Redes (Instagram/FB)
                  </span>
                  <p className="text-[11px] text-slate-600 leading-relaxed font-sans whitespace-pre-line">
                    {diffusionResult.socialPost}
                  </p>
                </div>
                <button
                  onClick={() => navigator.clipboard.writeText(diffusionResult.socialPost)}
                  className="mt-3 w-full py-1 bg-white border border-slate-200 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded text-[10px] font-bold transition-all"
                >
                  Copiar Post Completo
                </button>
              </div>

              <div className="bg-teal-50/40 border border-teal-100/60 rounded-xl p-3 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wider block mb-1">
                    🎙️ Guión de Radio Local
                  </span>
                  <p className="text-[11px] text-slate-600 leading-relaxed font-sans whitespace-pre-line">
                    {diffusionResult.radioScript}
                  </p>
                </div>
                <button
                  onClick={() => navigator.clipboard.writeText(diffusionResult.radioScript)}
                  className="mt-3 w-full py-1 bg-white border border-slate-200 text-slate-500 hover:text-teal-600 hover:bg-teal-50 rounded text-[10px] font-bold transition-all"
                >
                  Copiar Guión de Radio
                </button>
              </div>
            </div>
          ) : (
            <div className="border-t border-slate-100 pt-8 pb-4 text-center">
              <span className="text-xs text-slate-400 italic block">
                Ingrese el tema en la parte superior y pulse "Generar Difusión" para crear contenidos educativos listos para WhatsApp y medios de difusión.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
