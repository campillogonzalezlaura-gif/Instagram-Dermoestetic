/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, FormEvent, MouseEvent } from "react";
import {
  Sparkles,
  BookOpen,
  Calendar,
  Image as ImageIcon,
  Copy,
  Check,
  RotateCcw,
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  Trash2,
  Plus,
  Info,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Clock,
  Sparkle,
  PenSquare
} from "lucide-react";
import { DermasteticPost, PostCopy } from "./types";
import { brandGuidelines, preSetTreatments } from "./guidelines";

export default function App() {
  // Main Post state
  const [treatmentInput, setTreatmentInput] = useState("");
  const [selectedAngle, setSelectedAngle] = useState("Científico / Educativo");
  const [selectedTarget, setSelectedTarget] = useState("General");
  const [selectedTone, setSelectedTone] = useState("Médico Sofisticado");

  // Post generation process variables
  const [currentPost, setCurrentPost] = useState<DermasteticPost | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [apiNotification, setApiNotification] = useState<{
    type: "info" | "warning" | "success" | "error";
    message: string;
  } | null>(null);

  // Active view tabs
  const [activeTab, setActiveTab] = useState<"insta" | "editor" | "brand">("insta");
  
  // Library / Calendar states
  const [savedPosts, setSavedPosts] = useState<DermasteticPost[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>("Lunes");
  const [copiedStates, setCopiedStates] = useState<{ [key: string]: boolean }>({});

  // Loading quotes for Image generation (Clinical + Elegant Art Direction feels)
  const [loadingQuote, setLoadingQuote] = useState("");
  const imageLoadingQuotes = [
    "Sincronizando paleta de colores corporales (arena, crema y blanco clínico)...",
    "Ajustando enfoque macro para texturas de piel ultra-realistas...",
    "Configurando iluminación lateral difusa (estilo editorial de lujo)...",
    "Eliminando artefactos e instrumental médico tosco para favorecer elegancia...",
    "Proyectando el rigor estético de Dermastetic..."
  ];

  // Days of week for Calendar
  const daysOfWeek = [
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
    "Domingo"
  ];

  // Load and save from LocalStorage
  useEffect(() => {
    const saved = localStorage.getItem("dermastetic_posts");
    if (saved) {
      try {
        setSavedPosts(JSON.parse(saved));
      } catch (e) {
        console.error("Error reading saved posts", e);
      }
    }
  }, []);

  const savePostsToStorage = (posts: DermasteticPost[]) => {
    localStorage.setItem("dermastetic_posts", JSON.stringify(posts));
    setSavedPosts(posts);
  };

  // Image loading animation interval
  useEffect(() => {
    let quoteInterval: NodeJS.Timeout;
    if (isGeneratingImage) {
      setLoadingQuote(imageLoadingQuotes[0]);
      let index = 1;
      quoteInterval = setInterval(() => {
        setLoadingQuote(imageLoadingQuotes[index % imageLoadingQuotes.length]);
        index++;
      }, 3000);
    }
    return () => clearInterval(quoteInterval);
  }, [isGeneratingImage]);

  // Handle clinical post generator call
  const handleGeneratePost = async (e: FormEvent) => {
    e.preventDefault();
    const query = treatmentInput.trim();
    if (!query) return;

    setIsGenerating(true);
    setApiNotification(null);

    try {
      const response = await fetch("/api/generate-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          treatment: query,
          angle: selectedAngle,
          target: selectedTarget,
          tone: selectedTone
        })
      });

      if (!response.ok) {
        throw new Error("No se pudo obtener una respuesta del servidor.");
      }

      const data = await response.json();

      const newPost: DermasteticPost = {
        id: Date.now().toString(),
        treatment: data.treatmentName || query,
        angle: selectedAngle,
        target: selectedTarget,
        tone: selectedTone,
        imagePrompt: data.imagePrompt,
        createdAt: new Date().toLocaleDateString("es-ES"),
        copy: {
          hook: data.copy?.hook || "",
          body: data.copy?.body || "",
          cta: data.copy?.cta || "",
          hashtags: data.copy?.hashtags || ""
        }
      };

      setCurrentPost(newPost);
      setActiveTab("insta");

      if (data.offlineSimulated) {
        setApiNotification({
          type: "info",
          message: data.message
        });
      } else {
        setApiNotification({
          type: "success",
          message: "¡Post redactado con éxito! Generando ahora la imagen de manera directa..."
        });
      }

      // Automatically trigger real-time image generation directly!
      await handleGenerateImage(newPost);

    } catch (err: any) {
      console.error(err);
      setApiNotification({
        type: "error",
        message: err.message || "Ocurrió un error al contactar al servidor de Dermastetic."
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Handle actual clinical image generation with Imagen 4.0
  const handleGenerateImage = async (postToUse?: DermasteticPost) => {
    const post = postToUse || currentPost;
    if (!post) return;

    setIsGeneratingImage(true);
    try {
      const response = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: post.imagePrompt })
      });

      if (!response.ok) {
        throw new Error("Error en la llamada de generación de imagen.");
      }

      const data = await response.json();

      const updatedPost = {
        ...post,
        imageUrl: data.imageUrl
      };

      setCurrentPost(updatedPost);

      // If the post has been saved before, update it in the saved posts too
      const postExistsInSaved = savedPosts.some((p) => p.id === post.id);
      if (postExistsInSaved) {
        const nextSaved = savedPosts.map((p) =>
          p.id === post.id ? updatedPost : p
        );
        savePostsToStorage(nextSaved);
      }

      if (data.paidPlanRequired) {
        setApiNotification({
          type: "warning",
          message: data.message
        });
      } else if (data.offlineSimulated) {
        setApiNotification({
          type: "warning",
          message: data.message
        });
      } else {
        setApiNotification({
          type: "success",
          message: "¡Post e Imagen artística generados exitosamente con IA!"
        });
      }

    } catch (err: any) {
      console.error(err);
      setApiNotification({
        type: "error",
        message: "No se pudo autogenerar la imagen artística de forma automática. Inténtalo de nuevo usando el botón de regeneración."
      });
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // Modify currently generated post textareas
  const handleUpdateCopy = (key: keyof PostCopy, value: string) => {
    if (!currentPost) return;
    const updated = {
      ...currentPost,
      copy: {
        ...currentPost.copy,
        [key]: value
      }
    };
    setCurrentPost(updated);

    // Update in-place if already saved
    if (savedPosts.some((p) => p.id === currentPost.id)) {
      savePostsToStorage(savedPosts.map((p) => (p.id === currentPost.id ? updated : p)));
    }
  };

  // Save current post to Library
  const saveCurrentPost = () => {
    if (!currentPost) return;
    if (savedPosts.some((p) => p.id === currentPost.id)) {
      setApiNotification({
        type: "info",
        message: "Este post ya se encuentra guardado en tu biblioteca."
      });
      return;
    }

    const nextSaved = [...savedPosts, currentPost];
    savePostsToStorage(nextSaved);
    setApiNotification({
      type: "success",
      message: "Post guardado correctamente en tu biblioteca dermoestética."
    });
  };

  // Delete post from Library
  const handleDeletePost = (id: string, e: MouseEvent) => {
    e.stopPropagation();
    const filtered = savedPosts.filter((p) => p.id !== id);
    savePostsToStorage(filtered);

    if (currentPost?.id === id) {
      // Don't remove preview fully, just clear saved state reference or leave as is
    }

    setApiNotification({
      type: "info",
      message: "Post eliminado de la biblioteca."
    });
  };

  // Set post to active editor view
  const loadPostToEditor = (post: DermasteticPost) => {
    setCurrentPost(post);
    setTreatmentInput(post.treatment);
    setSelectedAngle(post.angle);
    setSelectedTarget(post.target);
    setSelectedTone(post.tone);
    setActiveTab("insta");
    setApiNotification({
      type: "success",
      message: `Cargada propuesta de "${post.treatment}" para edición dinámica.`
    });
  };

  // Copy text helper
  const triggerCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedStates((prev) => ({ ...prev, [label]: true }));
    setTimeout(() => {
      setCopiedStates((prev) => ({ ...prev, [label]: false }));
    }, 2000);
  };

  const getFullCopytext = (post: DermasteticPost) => {
    return `${post.copy.hook}\n\n${post.copy.body}\n\n${post.copy.cta}\n\n${post.copy.hashtags}`;
  };

  // Assign saved post to a Content Calendar Day
  const schedulePost = (post: DermasteticPost, day: string) => {
    const updated = {
      ...post,
      scheduledDate: day
    };
    
    const nextSaved = savedPosts.map((p) =>
      p.id === post.id ? updated : p
    );
    savePostsToStorage(nextSaved);
    
    if (currentPost?.id === post.id) {
      setCurrentPost(updated);
    }

    setApiNotification({
      type: "success",
      message: `¡Post de "${post.treatment}" agendado con éxito para el ${day}!`
    });
  };

  // Unschedule post from a Day
  const unschedulePost = (post: DermasteticPost) => {
    const updated = { ...post };
    delete updated.scheduledDate;

    const nextSaved = savedPosts.map((p) =>
      p.id === post.id ? updated : p
    );
    savePostsToStorage(nextSaved);

    if (currentPost?.id === post.id) {
      setCurrentPost(updated);
    }

    setApiNotification({
      type: "info",
      message: "Post retirado del calendario semanal."
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#2D2D2D] flex flex-col antialiased font-sans">
      {/* Sleek Interface Theme Header */}
      <header className="border-b border-[#E5E1D8] bg-white sticky top-0 z-40 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          {/* Brand Logo & Clinique aesthetics */}
          <div className="flex items-center gap-4">
            <div className="w-9 h-9 rounded-full bg-[#C5A059] flex items-center justify-center text-white font-serif font-semibold text-lg shadow-sm">
              D
            </div>
            <div className="flex items-center gap-3">
              <span className="font-serif text-xl font-light tracking-[0.2em] uppercase text-[#2D2D2D]">
                DERMASTETIC<span className="font-bold text-[#C5A059]">.</span>
              </span>
              <div className="h-4 w-px bg-[#E5E1D8]"></div>
              <span className="bg-[#F4F1EA] text-[#C5A059] text-[9px] font-bold font-sans tracking-[0.25em] px-2.5 py-1 rounded uppercase">
                Content Studio
              </span>
            </div>
          </div>

          {/* Quick info metadata & Status badge with custom theme tags */}
          <div className="flex items-center gap-4 text-[10px] uppercase font-bold tracking-widest">
            <div className="bg-[#F4F1EA] border border-[#E5E1D8] px-3 py-2 rounded-full flex items-center gap-2 text-gray-600 font-sans">
              <Clock className="w-3 h-3 text-[#C5A059]" />
              <span className="font-semibold text-gray-500">Hub Activo</span>
            </div>
            <a 
              href="https://dermastetic.es" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-[#C5A059] hover:text-[#b3956d] transition-colors inline-flex items-center gap-1 font-bold font-sans"
            >
              dermastetic.es 
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

        </div>
      </header>

      {/* Main workspace */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: Input Form and Settings (Span 5) */}
        <section className="lg:col-span-5 flex flex-col gap-6" id="input-controls-section">
          
          {/* Creator Configuration Card */}
          <div className="bg-white border border-[#E5E1D8] rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-2.5 mb-5 pb-2 border-b border-gray-100">
              <Sparkles className="w-5 h-5 text-[#C5A059]" />
              <h2 className="font-serif text-lg font-light tracking-wide text-[#2D2D2D]">Generador de Posts de Alta Conversión</h2>
            </div>

            <form onSubmit={handleGeneratePost} className="space-y-5">
              
              {/* Treatment / Matter input */}
              <div className="space-y-2">
                <label className="block text-[9px] uppercase tracking-widest font-bold text-[#C5A059]">
                  Tratamiento o tema dermoestético
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    maxLength={120}
                    placeholder="Ej. Relleno de labios o tratamiento de manchas..."
                    value={treatmentInput}
                    onChange={(e) => setTreatmentInput(e.target.value)}
                    className="w-full bg-[#F4F1EA] border border-[#E5E1D8] rounded px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:bg-white transition-all text-gray-800"
                  />
                </div>
                
                {/* Micro recommendation tags */}
                <div className="pt-2">
                  <span className="text-[10px] text-gray-500 block mb-1.5 font-sans font-medium">Recomendados:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {preSetTreatments.map((tr) => (
                      <button
                        key={tr.title}
                        type="button"
                        onClick={() => setTreatmentInput(tr.title)}
                        className={`text-[10px] px-2.5 py-1 rounded transition-all tracking-tight ${
                          treatmentInput === tr.title
                            ? "bg-[#C5A059] text-white border-[#C5A059]"
                            : "bg-[#F4F1EA] border-[#E5E1D8] text-gray-600 hover:border-gray-350"
                        }`}
                      >
                        {tr.title}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Angle selector */}
              <div className="space-y-2">
                <label className="block text-[9px] uppercase tracking-widest font-bold text-[#C5A059]">
                  Ángulo o Enfoque del Post
                </label>
                <select
                  value={selectedAngle}
                  onChange={(e) => setSelectedAngle(e.target.value)}
                  className="w-full bg-[#F4F1EA] border border-[#E5E1D8] rounded px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-[#C5A059] text-gray-705"
                >
                  <option value="Científico / Educativo">🔬 Científico / Divulgación Médica</option>
                  <option value="Preventivo Antienvejecimiento">⏱️ Preventivo / Retrasar el paso del tiempo</option>
                  <option value="Conversión / Reserva Directa">📅 Llamada a la Acción directa a Consulta</option>
                  <option value="Mitos y Realidades">🛡️ Desmentir dudas / Mitos vs Realidad</option>
                  <option value="Pregunta Frecuente (FAQ)">❓ Respuesta Directa a Pacientes</option>
                </select>
              </div>

              {/* Target / Public of client */}
              <div className="space-y-2">
                <label className="block text-[9px] uppercase tracking-widest font-bold text-[#C5A059]">
                  Público Objetivo Específico
                </label>
                <select
                  value={selectedTarget}
                  onChange={(e) => setSelectedTarget(e.target.value)}
                  className="w-full bg-[#F4F1EA] border border-[#E5E1D8] rounded px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-[#C5A059] text-gray-705"
                >
                  <option value="General">Pacientes Dermastetic Generales</option>
                  <option value="Pieles Maduras (40+)">Pieles Maduras (Flacidez, Volumen, Surcos 40+)</option>
                  <option value="Pacientes Prerrogativa (25-35)">Prevención y Armonización joven (25-35)</option>
                  <option value="Problemas Sebo o Marcas">Acné activo y cicatrices (Todas las edades)</option>
                </select>
              </div>

              {/* Tone settings */}
              <div className="space-y-2">
                <label className="block text-[9px] uppercase tracking-widest font-bold text-[#C5A059]">
                  Tono de Comunicación
                </label>
                <select
                  value={selectedTone}
                  onChange={(e) => setSelectedTone(e.target.value)}
                  className="w-full bg-[#F4F1EA] border border-[#E5E1D8] rounded px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-[#C5A059] text-gray-740"
                >
                  <option value="Médico Sofisticado">Médico Riguroso & Sofisticado (Aura Boutique)</option>
                  <option value="Empático y Cercano">Empático, Cálido y Divulgativo (Enfoque humano)</option>
                  <option value="Exclusivo de Lujo">Premium, Editorial Editorial e Intimista (Tratamiento VIP)</option>
                </select>
              </div>

              {/* Generate button (Sleek Theme Layout) */}
              <button
                type="submit"
                disabled={isGenerating}
                className="w-full py-4 bg-[#2D2D2D] hover:bg-black text-white text-[10px] tracking-[0.25em] uppercase font-bold transition-all shadow duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-wait rounded"
              >
                {isGenerating ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    <span>Generando contenido clínico...</span>
                  </>
                ) : (
                  <>
                    <Sparkle className="w-3.5 h-3.5 text-[#C5A059] animate-pulse" />
                    <span>Redactar Post de Alta Conversión</span>
                  </>
                )}
              </button>

            </form>
          </div>

          {/* Saved posts gallery (Visual Library) */}
          <div className="bg-white border border-[#E5E1D8] rounded-xl p-6 shadow-sm flex-1 flex flex-col min-h-[300px]">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#C5A059]" />
                <h3 className="font-serif text-base font-medium text-[#2D2D2D]">Biblioteca de Contenidos ({savedPosts.length})</h3>
              </div>
            </div>

            {savedPosts.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[#F4F1EA] rounded border border-dashed border-[#E5E1D8]">
                <span className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-gray-400 mb-2">
                  📂
                </span>
                <p className="text-xs text-gray-500 font-medium font-sans">No tienes ningún post guardado aún.</p>
                <p className="text-[11px] text-gray-450 mt-1 max-w-[200px]">Crea una propuesta y haz clic en "Guardar en Biblioteca" para guardarla sistemáticamente.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                {savedPosts.map((post) => (
                  <div
                    key={post.id}
                    onClick={() => loadPostToEditor(post)}
                    className={`p-3 rounded border text-left cursor-pointer transition-all flex items-center justify-between group ${
                      currentPost?.id === post.id
                        ? "bg-[#F4F1EA] border-[#C5A059]/40"
                        : "bg-[#FAF9F6] hover:bg-white border-[#E5E1D8]"
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-bold text-[#C5A059] bg-white px-1.5 py-0.5 rounded border border-[#E5E1D8] font-mono tracking-wider">
                          {post.createdAt}
                        </span>
                        {post.scheduledDate && (
                          <span className="text-[9px] font-bold text-gray-700 bg-[#F4F1EA] px-1.5 py-0.5 rounded border border-gray-300 font-sans tracking-wide">
                            📅 {post.scheduledDate}
                          </span>
                        )}
                      </div>
                      <h4 className="font-serif text-sm font-medium text-gray-800 truncate mt-1">{post.treatment}</h4>
                      <p className="text-[11px] text-gray-500 truncate">{post.copy.hook}</p>
                    </div>

                    <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const fulltext = getFullCopytext(post);
                          triggerCopy(fulltext, `lib-${post.id}`);
                        }}
                        className="p-1.5 hover:bg-white rounded text-gray-500 hover:text-gray-800 transition-colors"
                        title="Copiar Copy Completo"
                      >
                        {copiedStates[`lib-${post.id}`] ? (
                          <Check className="w-3.5 h-3.5 text-emerald-650" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        onClick={(e) => handleDeletePost(post.id, e)}
                        className="p-1.5 hover:bg-red-50 rounded text-gray-400 hover:text-red-700 transition-colors"
                        title="Eliminar de biblioteca"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </section>

        {/* RIGHT COLUMN: Results panel & Preview mockup (Span 7) */}
        <section className="lg:col-span-7 flex flex-col gap-6" id="output-rendered-post-section">
          
          {/* Notifications banner */}
          {apiNotification && (
            <div
              className={`p-4 rounded border text-sm flex items-start gap-3 shadow-sm transition-all ${
                apiNotification.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : apiNotification.type === "warning" || apiNotification.type === "info"
                  ? "bg-[#F4F1EA] border-[#C5A059]/30 text-[#8C6B3F]"
                  : "bg-rose-50 border-rose-200 text-rose-800"
              }`}
            >
              {apiNotification.type === "success" ? (
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : apiNotification.type === "warning" || apiNotification.type === "info" ? (
                <Info className="w-5 h-5 text-[#C5A059] shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <span className="font-semibold block text-[9px] uppercase tracking-wider mb-0.5">
                  {apiNotification.type === "success" ? "Operación Exitosa" : "Mensaje de Dermastetic"}
                </span>
                <p className="text-xs leading-relaxed">{apiNotification.message}</p>
              </div>
              <button
                onClick={() => setApiNotification(null)}
                className="text-xs font-mono opacity-65 hover:opacity-100 px-1 py-0.5"
              >
                ✕
              </button>
            </div>
          )}

          {/* Tab buttons */}
          <div className="bg-white border border-[#E5E1D8] rounded p-1.5 flex gap-2 shadow-sm">
            <button
              onClick={() => setActiveTab("insta")}
              className={`flex-1 py-2.5 px-4 rounded text-[10px] font-bold tracking-[0.2em] uppercase transition-all duration-200 ${
                activeTab === "insta"
                  ? "bg-[#2D2D2D] text-white"
                  : "text-gray-500 hover:bg-[#F4F1EA]"
              }`}
            >
              📱 Instagram Mockup
            </button>
            <button
              onClick={() => setActiveTab("editor")}
              className={`flex-1 py-2.5 px-4 rounded text-[10px] font-bold tracking-[0.2em] uppercase transition-all duration-200 ${
                activeTab === "editor"
                  ? "bg-[#2D2D2D] text-white"
                  : "text-gray-500 hover:bg-[#F4F1EA]"
              }`}
            >
              ✍️ Editor de Copys
            </button>
            <button
              onClick={() => setActiveTab("brand")}
              className={`flex-1 py-2.5 px-4 rounded text-[10px] font-bold tracking-[0.2em] uppercase transition-all duration-200 ${
                activeTab === "brand"
                  ? "bg-[#2D2D2D] text-white"
                  : "text-gray-500 hover:bg-[#F4F1EA]"
              }`}
            >
              📓 Guía de Marca
            </button>
          </div>

          {/* ACTIVE CONTENT VIEW - PREVIEW ACTIVE POST */}
          {currentPost ? (
            <div className="space-y-6">
              
              {/* Active Action Controls (Save/Copy / Schedule) */}
              <div className="bg-white border border-[#E5E1D8] rounded p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="min-w-0">
                  <span className="text-[9px] font-bold text-[#C5A059] uppercase tracking-[0.25em] block mb-1">PART 01 • Tratamiento Conceptual</span>
                  <p className="font-serif text-lg font-light italic text-[#2D2D2D] truncate">{currentPost.treatment}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={saveCurrentPost}
                    className="bg-[#F4F1EA] text-[#C5A059] hover:bg-[#C5A059] hover:text-white border border-[#C5A059]/40 font-bold px-4 py-2.5 rounded text-[10px] tracking-wider uppercase flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{savedPosts.some(p => p.id === currentPost.id) ? "Guardado ✓" : "Guardar en Biblioteca"}</span>
                  </button>

                  <button
                    onClick={() => {
                      const allcopy = getFullCopytext(currentPost);
                      triggerCopy(allcopy, "full-copy");
                    }}
                    className="bg-[#2D2D2D] text-white hover:bg-black font-bold px-4 py-2.5 rounded text-[10px] tracking-wider uppercase flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    {copiedStates["full-copy"] ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#C5A059]" />
                        <span>Copiado ✓</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar Todo</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* VIEW 1: Instagram feed device visual mockup */}
              {activeTab === "insta" && (
                <div className="flex justify-center">
                  <div className="w-full max-w-[480px] bg-white border border-[#E5E1D8] rounded overflow-hidden shadow-sm">
                    
                    {/* Mock Insta Head */}
                    <div className="px-4 py-3.5 flex items-center justify-between border-b border-[#E5E1D8]">
                      <div className="flex items-center gap-3">
                        {/* Elegant Profile Icon */}
                        <div className="w-8 h-8 rounded-full bg-[#F4F1EA] border border-[#E5E1D8] flex items-center justify-center font-serif text-[#C5A059] font-bold text-sm">
                          D
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold font-sans text-gray-900 tracking-tight hover:underline cursor-pointer">dermastetic.es</span>
                            <span className="w-3 h-3 bg-blue-500 rounded-full flex items-center justify-center text-white" title="Cuenta Médica Oficial">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          </div>
                          <span className="text-[9px] text-[#C5A059] font-sans tracking-wider block font-bold uppercase">Dermastetic • Medical Clinic</span>
                        </div>
                      </div>
                      <span className="text-gray-400 font-bold tracking-widest text-xs cursor-pointer select-none">•••</span>
                    </div>

                    {/* Mock Instagram Post Image Area */}
                    <div className="aspect-square w-full bg-[#FAF9F6] border-b border-[#E5E1D8] flex flex-col justify-between p-6 relative overflow-hidden group">
                      
                      {currentPost.imageUrl ? (
                        <>
                          <img
                            src={currentPost.imageUrl}
                            alt="Visual de lujo autogenerado por Imagen 4.0 para Dermastetic"
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                          <div className="absolute top-3 right-3 bg-black/60 text-white text-[9px] font-bold tracking-wider px-2 py-1 rounded-sm backdrop-blur-sm shadow-sm">
                            EDITORIAL GENERATION ✨
                          </div>
                        </>
                      ) : (
                        <div className="flex-1 flex flex-col justify-between relative z-10">
                          
                          {/* Design Header overlay */}
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-bold font-sans tracking-[0.25em] text-[#C5A059] bg-white border border-[#E5E1D8] px-2.5 py-1 rounded">
                              DERMASTETIC • ART DIRECTION
                            </span>
                          </div>

                          {/* Text prompt representation as mock art layout */}
                          <div className="my-auto text-center px-4 space-y-3">
                            <div className="w-12 h-12 bg-[#F4F1EA] rounded-full flex items-center justify-center mx-auto text-[#C5A059] border border-[#C5A059]/30 animate-pulse">
                              <ImageIcon className="w-5 h-5" />
                            </div>
                            <span className="text-[10px] uppercase font-bold text-[#C5A059] font-sans tracking-widest block">Propuesta de Dirección de Arte</span>
                            <p className="font-serif italic text-sm text-gray-600 leading-relaxed max-w-[320px] mx-auto">
                              "{currentPost.imagePrompt}"
                            </p>
                          </div>

                          {/* Image rendering request block */}
                          <div className="text-center pt-2">
                            <button
                              onClick={handleGenerateImage}
                              disabled={isGeneratingImage}
                              className="bg-[#2D2D2D] hover:bg-black text-white text-[9px] tracking-[0.25em] uppercase font-bold py-3 px-5 rounded transition-all shadow duration-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-[#C5A059]" />
                              <span>{isGeneratingImage ? "Pensando imagen..." : "Autogenerar Foto Realista de Lujo"}</span>
                            </button>
                          </div>

                        </div>
                      )}

                      {/* Gentle shimmering screen loader for clinical rendering rendering */}
                      {isGeneratingImage && (
                        <div className="absolute inset-0 bg-[#FAF9F6]/95 flex flex-col items-center justify-center p-6 text-center z-20">
                          <div className="w-8 h-8 rounded-full border-2 border-[#C5A059]/30 border-t-[#C5A059] animate-spin mb-4"></div>
                          
                          <span className="text-[9px] font-bold text-[#C5A059] font-sans uppercase tracking-[0.3em] block mb-1">
                            ART DIRECTION • PART 02
                          </span>
                          <span className="font-serif italic text-[#2D2D2D] text-base font-semibold max-w-[320px] mb-3 leading-tight">
                            Generando imagen clínica suntuosa...
                          </span>
                          <p className="text-[11px] text-[#6B7280] font-sans max-w-[280px] leading-relaxed italic animate-pulse">
                            "{loadingQuote}"
                          </p>
                        </div>
                      )}

                      {/* Artistic brand signature shadow overlay pattern */}
                      <div className="absolute bottom-0 inset-x-0 h-1/4 bg-gradient-to-t from-black/5 to-transparent pointer-events-none" />
                    </div>

                    {/* Meta actions bar */}
                    <div className="px-4 py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <Heart className="w-5.5 h-5.5 hover:text-red-500 transition-colors cursor-pointer stroke-[1.5]" />
                        <MessageCircle className="w-5.5 h-5.5 hover:text-gray-650 transition-colors cursor-pointer stroke-[1.5]" />
                        <Send className="w-5.5 h-5.5 hover:text-gray-650 transition-colors cursor-pointer stroke-[1.5]" />
                      </div>
                      <Bookmark className="w-5.5 h-5.5 hover:text-[#C5A059] transition-colors cursor-pointer stroke-[1.5]" />
                    </div>

                    {/* Social feedback likes count */}
                    <div className="px-4 pb-2 text-[11px] font-sans text-gray-800">
                      Le gusta a <strong className="font-semibold">dermastetic.es</strong> y <strong className="font-semibold">142 personas más</strong>
                    </div>

                    {/* Instagram Mock Caption & Copy text section */}
                    <div className="px-4 pb-5 text-xs font-sans text-gray-800 leading-relaxed border-t border-gray-50/50 pt-2.5">
                      
                      {/* Hook styled in Bold as high-conversion standard */}
                      <div className="mb-2">
                        <span className="font-bold mr-1.5 select-all">dermastetic.es</span>
                        <span className="font-semibold text-gray-950 text-[12.5px] tracking-tight">{currentPost.copy.hook}</span>
                      </div>

                      {/* Body section */}
                      <p className="text-gray-750 font-normal whitespace-pre-line mb-3">
                        {currentPost.copy.body}
                      </p>

                      {/* CTA line */}
                      <div className="text-gray-900 font-semibold mb-3 bg-[#F4F1EA] p-3 rounded border border-[#E5E1D8] text-[11.5px] italic leading-snug">
                        {currentPost.copy.cta}
                      </div>

                      {/* Hashtags styled with brand-book alignment */}
                      <div className="text-[#C5A059] hover:underline font-mono text-[11px] font-bold block">
                        {currentPost.copy.hashtags}
                      </div>

                      {/* Brand-book validation checklist inline */}
                      <div className="mt-4 pt-3.5 border-t border-gray-100 flex items-center gap-2 text-[10px] text-gray-400 uppercase font-sans tracking-wider font-bold">
                        <Check className="w-3.5 h-3.5 text-[#C5A059]" />
                        <span>Validado rigor editorial Dermastetic dermoestético</span>
                      </div>

                    </div>

                  </div>
                </div>
              )}

              {/* VIEW 2: Extended rich text copywriter editor */}
              {activeTab === "editor" && (
                <div className="bg-white border border-[#E5E1D8] rounded p-6 shadow-sm space-y-6">
                  
                  <div>
                    <span className="text-[9px] uppercase tracking-widest font-bold text-[#C5A059] mb-1 block">Part 02</span>
                    <h3 className="font-serif text-2xl font-light italic text-[#2D2D2D] mb-1">Editor de Copy de Alta Conversión</h3>
                    <p className="text-xs text-gray-500 font-sans">Ajusta cada una de las partes estratégicas del copy del post antes de copiar o publicarlo.</p>
                  </div>

                  <div className="space-y-4">
                    
                    {/* HOOK edit area */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] uppercase tracking-widest font-bold text-[#C5A059] font-sans flex items-center gap-1">
                          🪝 GANCHO (HOOK) DE ALTA CONVERSIÓN
                        </span>
                        <button
                          onClick={() => triggerCopy(currentPost.copy.hook, "hook")}
                          className="text-[11px] text-[#C5A059] hover:underline flex items-center gap-1 cursor-pointer font-bold uppercase tracking-wider text-[9px]"
                        >
                          {copiedStates["hook"] ? "Copiado ✓" : "Copiar"}
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={currentPost.copy.hook}
                        onChange={(e) => handleUpdateCopy("hook", e.target.value)}
                        className="w-full bg-[#FAF9F6] border border-[#E5E1D8] rounded p-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:bg-white text-gray-800 leading-relaxed font-sans font-semibold"
                      />
                    </div>

                    {/* BODY edit area */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] uppercase tracking-widest font-bold text-[#C5A059] font-sans flex items-center gap-1">
                          🧬 CUERPO (DIVULGACIÓN CIENTÍFICA ACCESIBLE)
                        </span>
                        <button
                          onClick={() => triggerCopy(currentPost.copy.body, "body")}
                          className="text-[11px] text-[#C5A059] hover:underline flex items-center gap-1 cursor-pointer font-bold uppercase tracking-wider text-[9px]"
                        >
                          {copiedStates["body"] ? "Copiado ✓" : "Copiar"}
                        </button>
                      </div>
                      <textarea
                        rows={6}
                        value={currentPost.copy.body}
                        onChange={(e) => handleUpdateCopy("body", e.target.value)}
                        className="w-full bg-[#FAF9F6] border border-[#E5E1D8] rounded p-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:bg-white text-gray-700 leading-relaxed font-sans"
                      />
                    </div>

                    {/* CTA edit area */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] uppercase tracking-widest font-bold text-[#C5A059] font-sans flex items-center gap-1">
                          💬 LLAMADA A LA ACCIÓN (CTA ELEGANTE)
                        </span>
                        <button
                          onClick={() => triggerCopy(currentPost.copy.cta, "cta")}
                          className="text-[11px] text-[#C5A059] hover:underline flex items-center gap-1 cursor-pointer font-bold uppercase tracking-wider text-[9px]"
                        >
                          {copiedStates["cta"] ? "Copiado ✓" : "Copiar"}
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={currentPost.copy.cta}
                        onChange={(e) => handleUpdateCopy("cta", e.target.value)}
                        className="w-full bg-[#FAF9F6] border border-[#E5E1D8] rounded p-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:bg-white text-[#2D2D2D] leading-relaxed font-sans italic font-medium"
                      />
                    </div>

                    {/* HASHTAGS edit area */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] uppercase tracking-widest font-bold text-[#C5A059] font-sans">
                          🏷️ HASHTAGS SELECCIONADOS
                        </span>
                        <button
                          onClick={() => triggerCopy(currentPost.copy.hashtags, "tags")}
                          className="text-[11px] text-[#C5A059] hover:underline flex items-center gap-1 cursor-pointer font-bold uppercase tracking-wider text-[9px]"
                        >
                          {copiedStates["tags"] ? "Copiado ✓" : "Copiar"}
                        </button>
                      </div>
                      <input
                        type="text"
                        value={currentPost.copy.hashtags}
                        onChange={(e) => handleUpdateCopy("hashtags", e.target.value)}
                        className="w-full bg-[#FAF9F6] border border-[#E5E1D8] rounded px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:bg-white text-gray-600 font-mono"
                      />
                    </div>

                  </div>

                </div>
              )}

              {/* VIEW 3: Brand manual book guidance */}
              {activeTab === "brand" && (
                <div className="bg-white border border-[#E5E1D8] rounded p-6 shadow-sm space-y-6">
                  
                  <div>
                    <span className="text-[9px] uppercase tracking-widest font-bold text-[#C5A059] mb-1 block">Part 03</span>
                    <h3 className="font-serif text-2xl font-light italic text-[#2D2D2D] mb-1">Guía Editorial de la Marca Dermastetic</h3>
                    <p className="text-xs text-gray-500 font-sans">Reglas estéticas redactadas para directores de contenido, copywriters y coordinadores clínicos.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {brandGuidelines.map((gl) => (
                      <div key={gl.key} className="bg-[#F4F1EA] border border-[#E5E1D8] rounded p-4 flex flex-col justify-between">
                        <div>
                          <span className="font-serif font-light italic text-[#2D2D2D] text-sm block mb-1.5">{gl.title}</span>
                          <p className="text-[11.5px] text-gray-650 leading-relaxed font-sans">{gl.content}</p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-[#E5E1D8] text-[10px] font-mono text-gray-500 whitespace-pre-wrap">
                          {gl.example}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-[#F4F1EA] border border-[#C5A059]/30 rounded p-4 text-xs space-y-2 leading-relaxed text-gray-700">
                    <span className="font-bold uppercase tracking-wider text-[#C5A059] font-sans text-[9px] tracking-widest flex items-center gap-1">
                      💡 GUÍA DE CONVERSIÓN INLINE:
                    </span>
                    <p>
                      El principal motor de conversión dermoestético es educar al paciente. Las personas no confían en ofertas baratas para tratamientos médicos faciales complejos como bótox u ojeras. Prefieren comprender la <strong>acción biológica</strong> y la <strong>experiencia sofisticada</strong> de la clínica.
                    </p>
                  </div>

                </div>
              )}

              {/* DYNAMIC CONTENT CALENDAR PLANNER (Elegantly structured) */}
              <div className="bg-white border border-[#E5E1D8] rounded p-6 shadow-sm space-y-5">
                
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-2 border-b border-gray-100 gap-2">
                  <div>
                    <h3 className="font-serif text-base font-medium text-[#2D2D2D] flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#C5A059]" />
                      <span>Calendario Semanal Dermastetic</span>
                    </h3>
                    <p className="text-xs text-gray-500 font-sans">Agenda tus propuestas guardadas a días específicos de tu plan mensual de marketing.</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500 font-sans">Asignar post a:</span>
                    <select
                      value={selectedDay}
                      onChange={(e) => setSelectedDay(e.target.value)}
                      className="bg-[#FAF9F6] border border-[#E5E1D8] rounded px-2.5 py-1.5 text-xs text-gray-700 font-sans focus:outline-none"
                    >
                      {daysOfWeek.map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>

                    <button
                      onClick={() => schedulePost(currentPost, selectedDay)}
                      className="bg-[#2D2D2D] text-white hover:bg-black font-bold uppercase tracking-wider px-3 py-2 rounded text-[10px] cursor-pointer transition-colors"
                      title="Agendar el post que estás viendo"
                    >
                      Agendar Post
                    </button>
                  </div>
                </div>

                {/* Calendar layout list */}
                <div className="grid grid-cols-1 md:grid-cols-7 gap-3 pt-2">
                  {daysOfWeek.map((day) => {
                    // Find posts scheduled on this day
                    const postsOnDay = savedPosts.filter((p) => p.scheduledDate === day);

                    return (
                      <div
                        key={day}
                        className={`p-3 rounded border flex flex-col justify-between min-h-[140px] text-left transition-all ${
                          postsOnDay.length > 0
                            ? "bg-[#F4F1EA] border-[#C5A059]/30"
                            : "bg-[#FAF9F6]/50 border-gray-200"
                        }`}
                      >
                        <div className="space-y-2">
                          <span className="text-[10px] font-bold text-gray-900 uppercase tracking-widest font-sans block border-b border-gray-150 pb-1">
                            {day}
                          </span>
                          
                          {postsOnDay.length === 0 ? (
                            <span className="text-[10px] text-gray-400 font-medium italic font-sans block pt-2">
                              Sin agendar
                            </span>
                          ) : (
                            <div className="space-y-2.5">
                              {postsOnDay.map((post) => (
                                <div key={post.id} className="bg-white p-2 rounded border border-gray-150 relative group shadow-2xs">
                                  <span className="font-serif text-[11px] font-semibold text-[#2D2D2D] block line-clamp-1">
                                    {post.treatment}
                                  </span>
                                  <p className="text-[9px] text-gray-505 line-clamp-2 mt-0.5 font-sans leading-relaxed">
                                    {post.copy.hook}
                                  </p>

                                  <div className="flex items-center justify-between mt-2 pt-1 border-t border-gray-50">
                                    <button
                                      onClick={() => loadPostToEditor(post)}
                                      className="text-[9px] text-[#C5A059] hover:underline font-bold"
                                      title="Cargar propuesta"
                                    >
                                      Editar
                                    </button>
                                    <button
                                      onClick={() => unschedulePost(post)}
                                      className="text-[9px] text-red-500 hover:underline"
                                      title="Quitar"
                                    >
                                      Quitar
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

              </div>

            </div>
          ) : (
            /* Blank state workspace */
            <div className="bg-white border border-[#E5E1D8] rounded p-12 text-center shadow-sm flex-1 flex flex-col items-center justify-center min-h-[500px]">
              
              <div className="w-16 h-16 bg-[#F4F1EA] rounded-full flex items-center justify-center text-2xl text-[#C5A059] border border-[#C5A059]/20 animate-pulse mb-4">
                ✨
              </div>

              <span className="text-[9px] tracking-[0.3em] font-bold text-[#C5A059] uppercase mb-1 block">Part 01</span>
              <h2 className="font-serif text-3xl font-light italic text-[#2D2D2D] mb-2">Diseño de Imagen & Rigor Editorial</h2>
              <p className="text-sm text-[#6B7280] max-w-[380px] leading-relaxed mx-auto mb-6">
                Escribe copys altamente magnéticos de dermoestética y obtén guías artísticas de lujo para cautivar a tu selecta audiencia en redes.
              </p>

              {/* Short action trigger cards */}
              <div className="w-full max-w-[460px] grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                <button
                  onClick={() => {
                    setTreatmentInput("Relleno de Labios con Ácido Hialurónico");
                    setSelectedAngle("Preventivo Antienvejecimiento");
                    setSelectedTone("Exclusivo de Lujo");
                  }}
                  className="p-4 bg-[#FAF9F6] border border-[#EBE8E2] rounded hover:border-[#C5A059]/55 transition-all text-xs"
                >
                  <span className="font-serif font-light italic text-[#2D2D2D] block text-sm mb-1">👄 Labios Hidratados</span>
                  <span className="text-[11px] text-gray-500 font-sans block leading-relaxed">Generación de relleno con Ácido Hialurónico en tono exclusivo de lujo.</span>
                </button>

                <button
                  onClick={() => {
                    setTreatmentInput("Protocolo de Rejuvenecimiento con Bótox");
                    setSelectedAngle("Científico / Educativo");
                    setSelectedTone("Médico Sofisticado");
                  }}
                  className="p-4 bg-[#FAF9F6] border border-[#EBE8E2] rounded hover:border-[#C5A059]/55 transition-all text-xs"
                >
                  <span className="font-serif font-light italic text-[#2D2D2D] block text-sm mb-1">⏱️ Mirada Descansada</span>
                  <span className="text-[11px] text-gray-500 font-sans block leading-relaxed">Atenuar arrugas dinámicas preservando expresividad natural con rigor.</span>
                </button>
              </div>

            </div>
          )}

        </section>

      </main>

      {/* Footer detailing rigor and professionalism */}
      <footer className="bg-white border-t border-[#E5E1D8] py-8 text-center mt-auto">
        <div className="max-w-7xl mx-auto px-4 divide-y divide-gray-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs text-[#6B7280] gap-4">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <span className="font-serif font-light text-[#2D2D2D] tracking-[0.2em] uppercase">DERMASTETIC<span className="font-bold text-[#C5A059]">.</span></span>
              <span>© {new Date().getFullYear()}</span>
            </div>
            <p className="font-sans leading-tight">Clínica de Medicina Dermoestética y Dermatología Avanzada. dermastetic.es</p>
          </div>
          <div className="pt-4 text-[10px] text-gray-400 max-w-2xl mx-auto leading-relaxed uppercase tracking-wider">
            Las propuestas y textos generados por esta herramienta de Inteligencia Artificial complementan las pautas de divulgación médica y no reemplazan el juicio técnico del facultativo. Valide los copys clínicos según la normativa sanitaria correspondiente de su región.
          </div>
        </div>
      </footer>
    </div>
  );
}
