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
        body: JSON.stringify({ 
          prompt: post.imagePrompt,
          treatment: post.treatment
        })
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
