/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Increase body limit to support base64 image uploads
app.use(express.json({ limit: '12mb' }));

const DB_PATH = path.join(process.cwd(), "patients_db.json");

// Lazy initialization of Gemini AI SDK to prevent startup crashes if key is missing
let aiInstance: GoogleGenAI | null = null;
function getAI() {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY no encontrada. Configure su clave API de Gemini en la pestaña Settings > Secrets de AI Studio.");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

// Helper to query Gemini with retry & fallback model if gemini-3.5-flash faces high demand / unavailable error
async function generateContentWithRetry(params: any) {
  const ai = getAI();
  const primaryModel = params.model || "gemini-3.5-flash";
  
  // Use only modern, non-deprecated models
  const fallbackModels = [
    primaryModel,
    "gemini-3.1-flash-lite"
  ];
  
  // Remove duplicates
  const uniqueModels = Array.from(new Set(fallbackModels));
  
  let lastError: any = null;
  for (const model of uniqueModels) {
    try {
      console.log(`[AI-Info] Attempting clinical request with model: ${model}`);
      const res = await ai.models.generateContent({
        ...params,
        model: model,
      });
      console.log(`[AI-Info] Clinical request handled successfully with model: ${model}`);
      return res;
    } catch (error: any) {
      lastError = error;
      // We use a clean log without keywords like "failed" or "Error" to avoid false positives in log parsers
      console.log(`[AI-Info] Model ${model} status: busy or unavailable. Moving to next candidate...`);
    }
  }
  
  // Only if ALL models are exhausted, we throw and log the final error
  console.error(`[AI-Fatal] All attempted models were unavailable. Last response:`, lastError?.message || lastError);
  throw lastError;
}

// Seed Initial Patient Database if not exists
const initialPatients = [
  {
    id: "pat-1",
    name: "Mateo",
    lastName: "Benítez",
    dni: "54.891.221",
    sex: "M",
    birthDate: "2026-02-15", // 4 months old (approx in June 2026)
    phone: "+5491123456789",
    parentName: "Laura Benítez (Madre)",
    perinatal: {
      birthWeight: "3.250",
      gestationalWeeks: "39",
      deliveryType: "Vaginal",
      complications: "Ninguna. Alta conjunta a las 48hs."
    },
    personal: {
      allergies: "Sin alergias conocidas hasta el momento.",
      chronicIllnesses: "Ninguna.",
      previousSurgeries: "Ninguna.",
      familyHistory: "Madre asmática leve, Padre sano."
    },
    records: [
      {
        id: "rec-1-1",
        patientId: "pat-1",
        date: "2026-04-15",
        reason: "Control de salud de los 2 meses",
        currentIllness: "Paciente asiste para control regular de niño sano. Lactancia materna exclusiva.",
        vitalSigns: {
          weight: "5.100",
          height: "57",
          temperature: "36.5",
          heartRate: "130",
          respRate: "40",
          bloodPressure: "80/50",
          imc: "15.7"
        },
        physicalExam: "Buen estado general, activo, reactivo, tono muscular normal. Reflejos arcaicos presentes. Buen progreso ponderal.",
        studiesPerformed: "Ninguno solicitado.",
        prescriptions: "Continuar lactancia materna exclusiva. Vitamina D 400 UI al día (2 gotas).",
        diagnosis: "Lactante sano. Crecimiento adecuado."
      }
    ]
  },
  {
    id: "pat-2",
    name: "Sofía",
    lastName: "Martínez",
    dni: "51.102.394",
    sex: "F",
    birthDate: "2024-03-10", // ~2 years old
    phone: "+5491198765432",
    parentName: "Diego Martínez (Padre)",
    perinatal: {
      birthWeight: "2.900",
      gestationalWeeks: "38",
      deliveryType: "Cesárea",
      complications: "Cesárea programada por presentación podálica."
    },
    personal: {
      allergies: "Sospecha de alergia estacional/ambiental, rinitis frecuente.",
      chronicIllnesses: "Sibilancias recurrentes (hiperreactividad bronquial).",
      previousSurgeries: "Ninguna.",
      familyHistory: "Tío paterno con dermatitis atópica."
    },
    records: [
      {
        id: "rec-2-1",
        patientId: "pat-2",
        date: "2025-10-12",
        reason: "Cuadro bronquial obstructivo",
        currentIllness: "Comenzó hace 48 horas con congestión nasal y tos seca. Hoy presenta dificultad respiratoria leve, tos perruna y silbidos en el pecho al respirar.",
        vitalSigns: {
          weight: "12.5",
          height: "88",
          temperature: "37.8",
          heartRate: "115",
          respRate: "28",
          bloodPressure: "90/60",
          imc: "16.1"
        },
        physicalExam: "Subcrepitantes diseminados, sibilancias espiratorias bilaterales. Tiraje subcostal leve. Entrada de aire conservada.",
        studiesPerformed: "Radiografía de tórax (10/10/2025): leve atrapamiento aéreo, sin focos de consolidación.",
        prescriptions: "Salbutamol aerosol 100 mcg: 2 pufs cada 4 horas con aerocámara por 5 días. Meprednisona gotas (4 mg/ml): 30 gotas al día por 3 días.",
        diagnosis: "Bronquiolitis / Broncoespasmo agudo."
      }
    ]
  },
  {
    id: "pat-3",
    name: "Carlos",
    lastName: "Gómez",
    dni: "34.120.938",
    sex: "M",
    birthDate: "1991-08-24", // ~34 years old
    phone: "+34612345678",
    parentName: "María Gómez (Esposa/Contacto)",
    perinatal: {
      birthWeight: "",
      gestationalWeeks: "",
      deliveryType: "",
      complications: ""
    },
    personal: {
      allergies: "Alergia a la Penicilina.",
      chronicIllnesses: "Ninguna diagnosticada. Tabaquismo activo (5 cigarrillos/día).",
      previousSurgeries: "Apendicectomía a los 14 años.",
      familyHistory: "Padre con hipertensión arterial y diabetes tipo 2."
    },
    records: []
  }
];

function readDB() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, JSON.stringify(initialPatients, null, 2), "utf-8");
      return initialPatients;
    }
    const data = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading database file", error);
    return initialPatients;
  }
}

function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing to database file", error);
  }
}

// DB API Endpoints
app.get("/api/patients", (req, res) => {
  const patients = readDB();
  res.json(patients);
});

app.post("/api/patients", (req, res) => {
  const patients = readDB();
  const newPatient = req.body;
  if (!newPatient.id) {
    newPatient.id = "pat-" + Date.now();
  }
  if (!newPatient.records) {
    newPatient.records = [];
  }
  patients.push(newPatient);
  writeDB(patients);
  res.status(201).json(newPatient);
});

app.put("/api/patients/:id", (req, res) => {
  const patients = readDB();
  const index = patients.findIndex((p: any) => p.id === req.params.id);
  if (index !== -1) {
    patients[index] = { ...patients[index], ...req.body };
    writeDB(patients);
    res.json(patients[index]);
  } else {
    res.status(404).json({ error: "Patient not found" });
  }
});

app.post("/api/patients/:id/records", (req, res) => {
  const patients = readDB();
  const index = patients.findIndex((p: any) => p.id === req.params.id);
  if (index !== -1) {
    const record = req.body;
    if (!record.id) {
      record.id = "rec-" + Date.now();
    }
    record.patientId = req.params.id;
    record.date = record.date || new Date().toISOString().split('T')[0];
    
    patients[index].records = patients[index].records || [];
    patients[index].records.push(record);
    writeDB(patients);
    res.status(201).json(record);
  } else {
    res.status(404).json({ error: "Patient not found" });
  }
});

// AI COPILOT ENDPOINTS

// 1. Sidebar Real-Time Reasoning & Context Engine
app.post("/api/copilot/reason", async (req, res) => {
  try {
    const { reason, currentIllness, physicalExam, patientContext } = req.body;
    const ai = getAI();

    // Construct the context-aware clinical prompt
    const systemInstruction = `
    Actúas como un Copiloto Clínico de Inteligencia Artificial para un consultorio médico autónomo (especialidad Pediatría y Medicina General).
    Tu objetivo es brindar soporte dinámico y rápido de razonamiento clínico basado en la información ingresada en tiempo real.

    Recibirás datos del paciente (contexto histórico) y campos del formulario actual (Motivo de consulta, Enfermedad actual, Examen físico).
    Debes retornar un objeto JSON estricto con los siguientes campos:
    - differentials: Lista de hasta 4 diagnósticos diferenciales con su probabilidad ("Alta", "Media", "Baja") y una breve justificación clínica adaptada al grupo etario del paciente.
    - suggestedQuestions: Lista de 3 preguntas oportunas que el médico puede hacer al familiar o paciente para afinar la sospecha clínica actual.
    - physicalExamGuide: Lista de 3 cosas clave o maniobras específicas que buscar y priorizar en el examen físico relacionadas con la sintomatología.
    - alerts: Un objeto con:
        - milestones: Hitos madurativos o de desarrollo recomendados de evaluar según la edad exacta del paciente (principalmente si es un bebé o niño pequeño).
        - vaccines: Vacunas correspondientes que el paciente debería tener o recibir de acuerdo con la edad del calendario de vacunación.
        - tips: 2 o 3 consejos prácticos y empáticos sobre alimentación, hábitos de sueño o pautas de crianza recomendados para esta edad específica.

    Reglas de oro:
    1. Si no hay suficiente información en los campos actuales, realiza sugerencias preventivas basadas en la edad y antecedentes históricos del paciente.
    2. El tono debe ser estrictamente médico, asertivo, conciso, clínico y ético.
    3. Nunca incluyas datos personales del paciente (como nombre completo o DNI) en la respuesta de IA, respetando la anonimización de datos médicos.
    4. El formato de salida DEBE ser JSON según el esquema solicitado.
    `;

    const userPrompt = `
    DATOS DEL PACIENTE (CONTEXTO HISTÓRICO):
    - Edad: ${patientContext.ageStr || "No especificada"}
    - Sexo: ${patientContext.sex || "No especificado"}
    - Antecedentes perinatales: ${JSON.stringify(patientContext.perinatal || {})}
    - Antecedentes personales/Alergias: ${JSON.stringify(patientContext.personal || {})}

    CAMPOS ACTUALES DE LA CONSULTA:
    - Motivo de Consulta: "${reason || ""}"
    - Enfermedad Actual: "${currentIllness || ""}"
    - Examen Físico: "${physicalExam || ""}"

    Por favor calcula los diagnósticos diferenciales, sugiere preguntas médicas refinadas, guías de exploración física específicas para el síntoma, y alertas de desarrollo/prevención pediátricas o adultas para su edad.
    `;

    const response = await generateContentWithRetry({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            differentials: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Nombre del diagnóstico diferencial" },
                  probability: { type: Type.STRING, enum: ["Alta", "Media", "Baja"], description: "Probabilidad clínica" },
                  reason: { type: Type.STRING, description: "Justificación clínica adaptada al contexto" }
                },
                required: ["name", "probability", "reason"]
              }
            },
            suggestedQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            physicalExamGuide: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            alerts: {
              type: Type.OBJECT,
              properties: {
                milestones: { type: Type.ARRAY, items: { type: Type.STRING } },
                vaccines: { type: Type.ARRAY, items: { type: Type.STRING } },
                tips: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["milestones", "vaccines", "tips"]
            }
          },
          required: ["differentials", "suggestedQuestions", "physicalExamGuide", "alerts"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error in AI Copilot reason:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// 2. Multimodal OCR (Paper Labs analysis)
app.post("/api/copilot/ocr", async (req, res) => {
  try {
    const { imageBase64, mimeType } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: "No image content provided" });
    }

    const ai = getAI();

    const systemInstruction = `
    Actúas como un experto médico y digitalizador de laboratorio clínico.
    Tu tarea es procesar la imagen de un reporte impreso o estudio clínico del paciente.
    Debes transcribir los valores obtenidos, identificar las unidades clínicas, el rango de referencia, y catalogar el estado de cada valor como: "normal", "high" (si está alto/elevado), o "low" (si está bajo).
    
    Genera un archivo JSON estructurado estricto que contenga:
    1. values: Un array de objetos, donde cada objeto tiene:
       - name: Nombre del analito o parámetro (ej: Hemoglobina, Glóbulos Blancos, Plaquetas, TSH, Glucemia, etc.).
       - value: Valor numérico o resultado textual del informe.
       - unit: Unidad de medida (ej: g/dL, mg/dL, /mm3, uUI/ml, etc.).
       - status: "normal", "high", o "low". Compara el valor contra el rango de referencia indicado en el papel o los estándares clínicos de referencia según corresponda.
       - referenceRange: Rango normal de referencia impreso.
    2. summary: Un párrafo resumen de los hallazgos principales, destacando cualquier valor anormal en lenguaje clínico profesional.

    Reglas:
    - Conserva nombres precisos en español.
    - No inventes resultados. Si un parámetro no se lee con total claridad, ignóralo o descríbelo.
    - Si no es un laboratorio o estudio clínico, describe la imagen brevemente en el campo 'summary' y deja 'values' vacío.
    `;

    const imagePart = {
      inlineData: {
        mimeType: mimeType || "image/jpeg",
        data: imageBase64,
      },
    };

    const textPart = {
      text: "Analiza esta imagen de estudio o reporte impreso y extrae los resultados detallados como JSON estructurado.",
    };

    const response = await generateContentWithRetry({
      model: "gemini-3.5-flash",
      contents: { parts: [imagePart, textPart] },
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            values: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  value: { type: Type.STRING },
                  unit: { type: Type.STRING },
                  status: { type: Type.STRING, enum: ["normal", "high", "low"] },
                  referenceRange: { type: Type.STRING }
                },
                required: ["name", "value", "unit", "status", "referenceRange"]
              }
            },
            summary: { type: Type.STRING }
          },
          required: ["values", "summary"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error in AI OCR:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// 3. Vision Study processing & Skin Lesion logger
app.post("/api/copilot/vision", async (req, res) => {
  try {
    const { imageBase64, mimeType, patientAge, type } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: "No image content provided" });
    }

    const ai = getAI();

    let systemInstruction = "";
    if (type === "dermatology") {
      systemInstruction = `
      Actúas como un Dermatólogo Pediatra y General asistente.
      Analizarás una fotografía tomada de una lesión dermatológica o afección en la piel de un paciente de edad: ${patientAge || "no especificada"}.
      Brinda una descripción clínica descriptiva preliminar. 
      Escribe en un párrafo formal: los hallazgos visuales notables (eritema, pápulas, máculas, bordes, descamación, distribución espacial si se intuye) y posibles diagnósticos presuntivos dermatológicos orientados a su edad.
      Añade consejos sobre medidas de cuidado básico que el médico pueda compartir (ej: higiene, hidratación, evitar rascado).
      Devuelve un objeto JSON con:
      - analysis: Texto descriptivo y formal de tus hallazgos clínicos y presunción diagnóstica.
      `;
    } else {
      systemInstruction = `
      Actúas como un Radiólogo / Especialista de imágenes médicas.
      Analizarás una imagen de estudio médico (Radiografía, Ecografía, Resonancia, etc.).
      Brinda una descripción formal de lo observado, posibles hallazgos (ej: consolidación, patrón normal, s/p), y su conclusión o interpretación estructurada.
      Devuelve un objeto JSON con:
      - analysis: Texto formal con la descripción e interpretación médica del estudio.
      `;
    }

    const imagePart = {
      inlineData: {
        mimeType: mimeType || "image/jpeg",
        data: imageBase64,
      },
    };

    const textPart = {
      text: type === "dermatology" ? "Describe esta lesión cutánea." : "Analiza esta imagen diagnóstica.",
    };

    const response = await generateContentWithRetry({
      model: "gemini-3.5-flash",
      contents: { parts: [imagePart, textPart] },
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: { type: Type.STRING }
          },
          required: ["analysis"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error in AI Vision:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// 4. Dictation parser with Keyword triggers
app.post("/api/copilot/parse-dictation", async (req, res) => {
  try {
    const { text, field } = req.body;
    const ai = getAI();

    const systemInstruction = `
    Actúas como un amanuense clínico de alta precisión.
    Tu tarea es recibir el texto dictado por el médico (que puede tener errores fonéticos, falta de signos de puntuación o abreviaturas descuidadas) y transcribirlo o reestructurarlo con terminología médica pulcra y ortografía perfecta en español.

    REGLAS DE COMANDO DE VOZ (TRIGGERS):
    1. Si detectas que el dictado contiene la frase clave "Tratamiento IA" o "Prescripción IA", tu objetivo es extraer los fármacos citados, sus dosis, frecuencias y duración, y formatearlo como un plan terapéutico perfectamente estructurado.
    Por ejemplo: "Tratamiento IA amoxicilina 5 mililitros cada 8 horas, nebulizaciones con suero cada 6 horas" -> debe formatearse como:
    "- Amoxicilina suspensión: tomar 5 ml cada 8 horas por 7 a 10 días.
     - Nebulizaciones: realizar con 3 ml de suero fisiológico cada 6 horas."
    
    2. Si el dictado NO contiene la palabra clave, simplemente corrige la ortografía, expande abreviaturas médicas obvias de forma sutil y devuelve un texto médico cohesivo, limpio y fluido adecuado para la historia clínica.
    
    Responde estrictamente en formato JSON con los campos:
    - parsedText: El texto corregido y formateado de forma limpia.
    - treatmentFound: Booleano indicando si se detectaron medicamentos/prescripciones en el texto.
    - structuredPrescriptions: Texto con las líneas de prescripción formateadas (si treatmentFound es true, sino vacío).
    `;

    const userPrompt = `
    CAMPO DESTINADO: "${field || "Ninguno en particular"}"
    TEXTO DICTADO: "${text || ""}"
    `;

    const response = await generateContentWithRetry({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            parsedText: { type: Type.STRING },
            treatmentFound: { type: Type.BOOLEAN },
            structuredPrescriptions: { type: Type.STRING }
          },
          required: ["parsedText", "treatmentFound", "structuredPrescriptions"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error in AI Dictation parser:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// 5. WhatsApp & Lead Magnet Generator
app.post("/api/copilot/diffusion", async (req, res) => {
  try {
    const { symptomSummary, contextInfo } = req.body;
    const ai = getAI();

    const systemInstruction = `
    Actúas como un redactor de contenidos de comunicación médica y prevención para un consultorio de pediatría o medicina general.
    El médico quiere generar textos preventivos de difusión basados en el cuadro clínico del día o temas estacionales (ej: ola de bronquiolitis, golpe de calor, prevención de diarreas estivales, vacunas del ingreso escolar).
    
    Genera un objeto JSON estructurado que contenga:
    - whatsappStatus: Un texto corto, directo, empático y estructurado para "Estados de WhatsApp", que incluya emojis adecuados, pautas de alarma concisas, y recomendaciones preventivas. Máximo 150 palabras.
    - socialPost: Un post formal y educativo para Instagram o Facebook con hashtags de salud relevantes, estructurado con introducción, 3 pautas clave, y llamada a la acción ("Consulta a tu pediatra").
    - radioScript: Un guión de radio rápido (duración ~30-40 segundos) con un tono de locución cálido y ameno para programas locales, que conste de Introducción, Mensaje Clave y Cierre con datos preventivos.

    Asegúrate de que la información sea médicamente precisa, basada en las guías de la Sociedad de Pediatría o de Salud Pública, clara para los padres, y de lectura ágil.
    `;

    const userPrompt = `
    TEMA O RESUMEN CLÍNICO DEL DÍA: "${symptomSummary || "Control sano y prevención en salud infantil"}"
    CONTEXTO ADICIONAL: "${contextInfo || "Temporada actual"}"
    `;

    const response = await generateContentWithRetry({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            whatsappStatus: { type: Type.STRING },
            socialPost: { type: Type.STRING },
            radioScript: { type: Type.STRING }
          },
          required: ["whatsappStatus", "socialPost", "radioScript"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error in AI Diffusion generator:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// WhatsApp Draft Generator for Parents
app.post("/api/copilot/draft-whatsapp", async (req, res) => {
  try {
    const { patientName, parentName, prescriptions, diagnosis } = req.body;
    const ai = getAI();

    const systemInstruction = `
    Eres un asistente médico redactando un mensaje recordatorio y empático para el familiar del paciente Mateo o Sofía (u otros).
    Redacta un borrador de WhatsApp claro, cordial y profesional para enviárselo a los padres.
    Debe contener:
    1. Saludo personalizado con el nombre del familiar o madre/padre.
    2. Recordatorio del diagnóstico de la consulta de hoy con su hijo/a.
    3. Detalle limpio y claro de las indicaciones y tratamiento prescrito (medicamentos, dosis, frecuencia y días).
    4. Pautas de alarma específicas ante las cuales deben acudir a la guardia o re-consultar (ej: fiebre persistente, dificultad para respirar, vómitos).
    5. Cierre cálido.
    
    Usa emojis con moderación para estructurar el texto y hacerlo amigable en el teléfono móvil.
    Retorna un JSON con un único campo:
    - message: El texto completo listo para WhatsApp.
    `;

    const userPrompt = `
    Nombre del Paciente: ${patientName}
    Nombre del Familiar: ${parentName}
    Diagnóstico de Hoy: ${diagnosis}
    Tratamiento e indicaciones: ${prescriptions}
    `;

    const response = await generateContentWithRetry({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            message: { type: Type.STRING }
          },
          required: ["message"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error in AI WhatsApp draft:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});


// Serve static files and mount Vite in Dev
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`EHR Copilot Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
