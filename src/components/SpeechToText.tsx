/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Mic, MicOff, Loader2, Sparkles, Check } from "lucide-react";

interface SpeechToTextButtonProps {
  field: string;
  onTranscript: (rawText: string) => void;
  onParsed: (parsedText: string) => void;
}

export function SpeechToTextButton({ field, onTranscript, onParsed }: SpeechToTextButtonProps) {
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [apiSuccess, setApiSuccess] = useState(false);

  useEffect(() => {
    // Check for SpeechRecognition in window
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false; // single phrase dictation is best for precision
      rec.interimResults = false;
      rec.lang = "es-ES"; // Default to spanish for latin america/spain

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
      };

      rec.onresult = async (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          onTranscript(transcript);
          await parseDictationWithAI(transcript);
        }
      };

      setRecognition(rec);
    }
  }, [onTranscript]);

  const parseDictationWithAI = async (text: string) => {
    setIsProcessing(true);
    try {
      const response = await fetch("/api/copilot/parse-dictation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text, field }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.treatmentFound && field === "prescriptions") {
          onParsed(data.structuredPrescriptions || data.parsedText);
        } else {
          onParsed(data.parsedText);
        }
        setApiSuccess(true);
        setTimeout(() => setApiSuccess(false), 2000);
      } else {
        console.error("Failed to parse dictation using AI");
      }
    } catch (e) {
      console.error("Error calling dictation parser endpoint:", e);
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleListening = () => {
    if (!recognition) {
      alert("La API de reconocimiento de voz no está soportada en este navegador. Por favor use Google Chrome o Microsoft Edge.");
      return;
    }

    if (isListening) {
      recognition.stop();
    } else {
      recognition.start();
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      {isListening && (
        <span className="text-[10px] text-red-600 animate-pulse font-medium flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-red-600 block"></span>
          Escuchando...
        </span>
      )}
      {isProcessing && (
        <span className="text-[10px] text-indigo-600 font-medium flex items-center gap-1">
          <Loader2 className="w-3 h-3 animate-spin" />
          Procesando dictado...
        </span>
      )}
      {apiSuccess && (
        <span className="text-[10px] text-emerald-600 font-medium flex items-center gap-1">
          <Check className="w-3 h-3" />
          IA adaptada
        </span>
      )}

      <button
        type="button"
        onClick={toggleListening}
        title={isListening ? "Detener Dictado" : "Iniciar Dictado por Voz"}
        className={`p-1.5 rounded-lg border transition-all flex items-center gap-1 ${
          isListening
            ? "bg-red-50 border-red-200 text-red-600 animate-pulse"
            : "bg-slate-50 border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50/50"
        }`}
      >
        {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}
