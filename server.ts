/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-loaded GoogleGenAI Client
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY is not defined or configured in Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// 1. ENDPOINT: Generate Instagram Post (Prompt + Copywriting)
app.post("/api/generate-post", async (req, res) => {
  const { treatment, angle, target, tone } = req.body;

  if (!treatment) {
    return res.status(400).json({ error: "El tratamiento es requerido." });
  }

  try {
    const ai = getGeminiClient();

    const systemInstruction = `
      Actúas como un Copywriter y Director de Arte experto en dermoestética para la prestigiosa clínica "Dermastetic" (dermastetic.es).
      Tu objetivo es conceptualizar y redactar un post de Instagram de alta conversión, sumamente elegante, sofisticado y riguroso.
      
      Normas editoriales de Dermastetic:
      - Rigor científico y elegancia de lujo de la mano. Sin sensacionalismos de "solución milagro".
      - Estructura el copy con:
        1. Gancho (Hook): Una primera frase arrolladora, magnética, que capte la atención de la audiencia objetivo.
        2. Cuerpo: Explicación clara del procedimiento, sus beneficios fisiológicos/estéticos y resultados reales. Tono experto pero accesible.
        3. Llamado a la Acción (CTA): Sutil, elegante, invitando a programar una valoración médica o visitar dermastetic.es.
        4. Hashtags: De 3 a 5 hashtags sumamente estéticos y selectivos.
      - Para la Propuesta de Imagen (Prompt para Imagen/Fotografía):
        - Describe una escena limpia, sumamente minimalista, de editorial de lujo (estilo Vogue o Harper's Bazaar de medicina estética).
        - Incluye detalles de iluminación suave, tonos corporales de piel realistas, texturas biológicas, primeros planos de productos, sin clichés médicos de agujas exageradas antes de la inyección. Busca proyectar sofisticación.
    `;

    const promptText = `
      Genera un post sobre el tratamiento o tema: "${treatment}".
      Ángulo/Enfoque de contenido preferido: ${angle || "General / Informativo"}.
      Público Objetivo: ${target || "General interesado en cuidado de la piel"}.
      Tono de marca: ${tone || "Profesional y Elegante"}.
      
      Estructura la respuesta estrictamente en formato JSON utilizando el esquema requerido.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptText,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.8,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            treatmentName: { type: Type.STRING, description: "Nombre estético del tratamiento o tema." },
            imagePrompt: { type: Type.STRING, description: "Propuesta de imagen (prompt artístico dermoestético en español) de alta calidad física." },
            copy: {
              type: Type.OBJECT,
              properties: {
                hook: { type: Type.STRING, description: "Hook inicial provocativo, suntuoso y elegante." },
                body: { type: Type.STRING, description: "Cuerpo del texto divulgativo, riguroso y empático adaptado al público objetivo." },
                cta: { type: Type.STRING, description: "Llamado a la acción sutil incitando a reservar consulta." },
                hashtags: { type: Type.STRING, description: "3-5 hashtags sumamente exclusivos." }
              },
              required: ["hook", "body", "cta", "hashtags"]
            }
          },
          required: ["treatmentName", "imagePrompt", "copy"]
        }
      }
    });

    if (!response.text) {
      throw new Error("No se recibió respuesta de texto del modelo.");
    }

    const data = JSON.parse(response.text);
    res.json(data);

  } catch (error: any) {
    console.error("Error generating post with Gemini:", error);
    
    // Check if key is missing and return a friendly error message for the client UI rather than crashing
    const isApiKeyMissing = error.message && (
      error.message.includes("GEMINI_API_KEY") || 
      error.message.includes("API key not valid") || 
      error.message.includes("not defined")
    );

    if (isApiKeyMissing) {
      // Return a simulated high-quality dermoesthetic post so the user can beautifuly experience the app 
      // even if they are in preview before pasting their actual Gemini API Key! This is incredibly robust!
      console.log("Serving offline simulated content due to lack of standard active GEMINI KEY");
      
      const mockedResponse = getMockedDermasteticPost(treatment, angle, target, tone);
      return res.json({
        ...mockedResponse,
        offlineSimulated: true,
        message: "Mostrando contenido simulado de alta calidad. Configura tu GEMINI_API_KEY en la sección Secrets si deseas generación por Inteligencia Artificial en tiempo real."
      });
    }

    res.status(500).json({ error: error.message || "Error al procesar la solicitud." });
  }
});

// Smart, ultra-clean aesthetic minimalist fallback image mapped directly to the keyword/treatment to prevent generic placeholders
function getCleanAestheticFallbackImage(keyword: string): string {
  const kw = (keyword || "").toLowerCase();

  // 1. Botox, Toxina, Mirada, Arrugas y Expresión
  if (kw.includes("botox") || kw.includes("bótox") || kw.includes("toxina") || kw.includes("mirada") || kw.includes("arruga") || kw.includes("expresión") || kw.includes("frente")) {
    const images = [
      "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?q=80&w=600&auto=format&fit=crop", // soft natural skin close-up
      "https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?q=80&w=600&auto=format&fit=crop", // elegant modern laboratory vibes
      "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?q=80&w=600&auto=format&fit=crop"  // tranquil minimal soft skin focus
    ];
    return images[Math.floor(Math.random() * images.length)];
  }

  // 2. Ácido Hialurónico, Hydra, Labios, Relleno, Lips, Volúmenes
  if (kw.includes("labio") || kw.includes("lip") || kw.includes("hialurónico") || kw.includes("relleno") || kw.includes("volumen") || kw.includes("hidratación") || kw.includes("hydra")) {
    const images = [
      "https://images.unsplash.com/photo-1608248597481-496100c8c836?q=80&w=600&auto=format&fit=crop", // clean dense gel droplet with minimalist glass dropper
      "https://images.unsplash.com/photo-1626015276681-2b446c757c63?q=80&w=600&auto=format&fit=crop", // pure texture droplet on immaculate marble
      "https://images.unsplash.com/photo-1500840244315-7a31622d03f2?q=80&w=600&auto=format&fit=crop"  // soft touch of skin and hydration
    ];
    return images[Math.floor(Math.random() * images.length)];
  }

  // 3. Láser, Manchas, Melasma, Peeling, Exfoliación, Luminosidad, Tono unificado
  if (kw.includes("láser") || kw.includes("laser") || kw.includes("mancha") || kw.includes("melasma") || kw.includes("peeling") || kw.includes("exfolia") || kw.includes("luminosidad") || kw.includes("tono") || kw.includes("unifica")) {
    const images = [
      "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?q=80&w=600&auto=format&fit=crop", // precise clinical spot-free dermo aesthetic facial towel
      "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?q=80&w=600&auto=format&fit=crop", // beautiful minimalist laser-style beam reflecting softly
      "https://images.unsplash.com/photo-1515377905703-c4788e51af15?q=80&w=600&auto=format&fit=crop"  // radiant, shiny luxury dermo glow oil drops on skin
    ];
    return images[Math.floor(Math.random() * images.length)];
  }

  // 4. Acné, Limpieza, Pureza, Grasa, Exfoliante, Carbon, Poros, Suciedad, Exfoliar
  if (kw.includes("acné") || kw.includes("acne") || kw.includes("limpieza") || kw.includes("grasa") || kw.includes("poro") || kw.includes("carbon") || kw.includes("purifica") || kw.includes("limpiar")) {
    const images = [
      "https://images.unsplash.com/photo-1556228720-195a672e8a03?q=80&w=600&auto=format&fit=crop", // pure skincare apothecary glass container on clean textured stones
      "https://images.unsplash.com/photo-1540555700478-4be289fbecef?q=80&w=600&auto=format&fit=crop", // professional clean laboratory glassware / clinical purity
      "https://images.unsplash.com/photo-1501719183311-df53de6be99e?q=80&w=600&auto=format&fit=crop"  // crystal-clear water splash representing total purification
    ];
    return images[Math.floor(Math.random() * images.length)];
  }

  // 5. Colágeno, Flacidez, Tensor, Hilo, Cuello, Óvalo facial, Reafirmante
  if (kw.includes("colágeno") || kw.includes("colageno") || kw.includes("flacidez") || kw.includes("tensor") || kw.includes("hilo") || kw.includes("óvalo") || kw.includes("reafirma")) {
    const images = [
      "https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?q=80&w=600&auto=format&fit=crop", // luxurious golden skincare serum ampoule
      "https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?q=80&w=600&auto=format&fit=crop", // clinical pure layout detail
      "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?q=80&w=600&auto=format&fit=crop"  // tight pure elastic facial skin close up
    ];
    return images[Math.floor(Math.random() * images.length)];
  }

  // General elegant skincare / default
  const generalImages = [
    "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=600&auto=format&fit=crop", // immaculate minimalist skincare serums with clean backdrops
    "https://images.unsplash.com/photo-1617897903246-719242758050?q=80&w=600&auto=format&fit=crop", // organic warm beige cosmetic jars with smooth drop shadows
    "https://images.unsplash.com/photo-1608248597481-496100c8c836?q=80&w=600&auto=format&fit=crop"  // pristine glass serum dropping close up
  ];
  return generalImages[Math.floor(Math.random() * generalImages.length)];
}

// 2. ENDPOINT: Generate Image with Imagen 4.0
app.post("/api/generate-image", async (req, res) => {
  const { prompt, treatment } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "El prompt para imagen es un parámetro requerido." });
  }

  try {
    const ai = getGeminiClient();

    // Prioritize an extremely clean, minimalist aesthetic that strictly centers on the keyword/treatment
    const focusKeyword = treatment ? `, focusing specifically on the dermoesthetic concept of ${treatment}` : "";
    const enhancedPrompt = `Extremely minimalist and clean studio photography${focusKeyword}. ${prompt}. High-end luxury clinical editorial style. Soft pure off-white or light warm beige background, broad empty negative space, ultra-high-fidelity clean skin textures or aesthetic glass product vessel, perfect soft shadows, award-winning beauty visual, 8k, photorealistic.`;

    console.log("Generating image with prompt via Imagen 4.0...");
    const response = await ai.models.generateImages({
      model: "imagen-4.0-generate-001",
      prompt: enhancedPrompt,
      config: {
        numberOfImages: 1,
        outputMimeType: "image/jpeg",
        aspectRatio: "1:1",
      },
    });

    if (response.generatedImages && response.generatedImages[0]?.image?.imageBytes) {
      const base64Bytes = response.generatedImages[0].image.imageBytes;
      const imageUrl = `data:image/jpeg;base64,${base64Bytes}`;
      return res.json({ imageUrl });
    } else {
      throw new Error("No se obtuvieron bytes de imagen válidos.");
    }

  } catch (error: any) {
    const errorStr = String(error?.message || error || "");
    const errorJSONStr = typeof error === "object" && error !== null ? JSON.stringify(error) : "";
    const combinedErrorText = (errorStr + " " + errorJSONStr).toLowerCase();

    const isPaidPlanRequired = 
      combinedErrorText.includes("paid plans") || 
      combinedErrorText.includes("upgrade your account") || 
      combinedErrorText.includes("invalid_argument") || 
      error?.status === "INVALID_ARGUMENT" ||
      error?.status === 400 ||
      error?.code === 400;

    if (isPaidPlanRequired) {
      console.log("Nota de Sistema: Imagen regulado por Cuenta de Pago (Paid Plan) en Google AI Studio. Aplicando preselección minimalista premium.");
    } else {
      console.error("Error generating image via Imagen:", error);
    }

    // Get a highly specific, minimal & clean dermoesthetic fallback image related specifically to the keyword/treatment!
    const queryForFallback = treatment || prompt || "";
    const fallbackUrl = getCleanAestheticFallbackImage(queryForFallback);

    if (isPaidPlanRequired) {
      return res.json({
        imageUrl: fallbackUrl,
        offlineSimulated: true,
        paidPlanRequired: true,
        message: "Imagen requiere una Cuenta de Pago (Paid Plan) en Google AI Studio. Para mantener una estética impecable y minimalista acorde con tu búsqueda, hemos cargado una composición artística dermoestética relevante de forma instantánea."
      });
    }

    res.json({
      imageUrl: fallbackUrl,
      offlineSimulated: true,
      message: "Se está utilizando una imagen minimalista de cortesía asociada a tu tratamiento dermoestético. Para habilitar Imagen 4.0 en tiempo real y que autogenere tomas clínicas editorial únicas, configura tu GEMINI_API_KEY en Secrets."
    });
  }
});

// Mocked response generator for offline fallback/safeguard
function getMockedDermasteticPost(treatment: string, angle: string, target: string, tone: string) {
  const treatmentLC = treatment.toLowerCase();
  
  if (treatmentLC.includes("toxina") || treatmentLC.includes("botox") || treatmentLC.includes("bótox")) {
    return {
      treatmentName: "Armonización con Toxina Botulínica",
      imagePrompt: "Primer plano elegante e hiperrealista de una piel madura y luminosa en la zona de la mirada. Iluminación natural de estudio con tonos arena y crema. Estilo editorial de belleza de lujo, transmitiendo descanso y tersura natural.",
      copy: {
        hook: "La mejor versión de tu piel no es artificial; es simplemente tu mirada más libre, descansada y luminosa.",
        body: "En Dermastetic entendemos la Toxina Botulínica como un arte de la modulación muscular, no de la inmovilidad. Nuestro enfoque busca suavizar las líneas de expresión dinámicas, devolviendo frescura inmediata al tercio superior y respetando la expresividad e identidad que te hacen única. Medicina basada en el detalle anatómico y la elegancia.",
        cta: "Agenda tu consulta diagnóstica de cortesía con nuestro equipo médico líder en dermastetic.es o haciendo clic en el enlace de nuestra biografía.",
        hashtags: "#Dermastetic #ToxinaBotulinica #MiradaDespejada #EleganciaClinica #SkinArchitecture"
      }
    };
  }

  if (treatmentLC.includes("ácido") || treatmentLC.includes("hialurónico") || treatmentLC.includes("relleno") || treatmentLC.includes("labios")) {
    return {
      treatmentName: "Relleno Estructural con Ácido Hialurónico",
      imagePrompt: "Primer plano simétrico y minimalista de un frasco de vidrio esmerilado translúcido con un gotero, revelando una textura de gel denso y purísimo de Ácido Hialurónico. Fondo crema con luz oblicua suave, sugiriendo máxima hidratación y densidad.",
      copy: {
        hook: "¿Y si reponer volumen fuera sinónimo de restablecer la armonía estructural de tus rasgos?",
        body: "La pérdida de soporte y compartimentos grasos es la causante principal del cansancio facial. Con el Ácido Hialurónico médico de Dermastetic de alta reticulación, reposicionamos las sombras y los volúmenes perdidos en pómulos, ojeras o surco nasogeniano. Diseñamos un andamiaje invisible que realza tu contorno de manera sutil y balanceada.",
        cta: "Descubre tu plan de armonización personalizado reservando en nuestra web dermastetic.es o enviándonos un mensaje directo.",
        hashtags: "#Dermastetic #AcidoHialuronico #ArmonizacionFacial #BellezaSutil #DermatoEstetica"
      }
    };
  }

  if (treatmentLC.includes("manchas") || treatmentLC.includes("melasma") || treatmentLC.includes("láser") || treatmentLC.includes("solar")) {
    return {
      treatmentName: "Protocolo Despigmentante Dermastetic",
      imagePrompt: "Retrato plano medio de una mujer con piel radiante, libre de imperfecciones, de hombros descubiertos, bañada por una luz natural cálida. Enfoque suave, estética de revista de belleza dermatológica de lujo.",
      copy: {
        hook: "Las manchas solares y el melasma tienen memoria, pero tu piel también posee la capacidad de renovarse por completo.",
        body: "Nuestros protocolos despigmentantes médicos de Dermastetic combinan peelings químicos de grado médico con tecnología láser avanzada. Desconectamos la sobreproducción de melanina a nivel celular para revelar un tono uniforme, una textura lisa y una luminosidad nativa que parecía apagada. Un diagnóstico clínico es fundamental para tratar el pigmento de forma segura.",
        cta: "Recupera la uniformidad de tu tono cutáneo. Reserva hoy tu cita en dermastetic.es de manera directa.",
        hashtags: "#Dermastetic #TratamientoManchas #MelasmaClinical #LaserLuminosidad #SkinCareExpert"
      }
    };
  }

  // Default generic fallback
  return {
    treatmentName: treatment,
    imagePrompt: `Fotografía editorial minimalista inspirada en "${treatment}". Tonos cálidos y naturales de piel expuestos a iluminación suave y difusa. Primer plano artístico de texturas de suero purísimo o de piel de aspecto saludable, húmedo y radiante. Libre de clichés clínicos exagerados, transmitiendo lujo sensorial y rigor científico.`,
    copy: {
      hook: `¿Qué importancia le concedes a la salud real de tu piel al elegir un tratamiento de vanguardia?`,
      body: `En Dermastetic Clinic, concebimos cada protocolo de "${treatment}" bajo estrictos estándares científicos del más alto nivel. No se trata simplemente de embellecer la superficie, sino de promover la regeneración y protección estructural celular profunda. Diseñamos planes personalizados que respetan la belleza natural y la armonía facial con resultados progresivos y duraderos.`,
      cta: "Visítanos en dermastetic.es o escríbenos por mensaje privado para coordinar una valoración científica personalizada con nuestros especialistas dermoestéticos.",
      hashtags: `#Dermastetic #CuidadoDeLaPiel #MedicinaDermoestetica #PielSaludable #TratamientoPersonalizado`
    }
  };
}

// Vite Server Setup for Full-Stack Interaction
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
    console.log(`Dermastetic Server running on http://localhost:${PORT}`);
  });
}

startServer();
