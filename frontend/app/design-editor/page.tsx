
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ActiveSelection, Group, type Canvas, type FabricObject } from "fabric";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4200/graphql";

type SavedDesign = {
  id: string;
  designName?: string;
  productId?: string;
  productName?: string;
  editorData?: string;
  canvas?: { width?: number; height?: number; unit?: string };
  printSettings?: { dpi?: number; bleed?: number; safeMargin?: number };
  selectedOptions?: Array<{ key: string; value: string }>;
  quantity?: number;
};

type TemplateStyle = {
  background: string;
  accent: string;
  subtitle: string;
};

type SelectedProduct = {
  id: string;
  name: string;
  slug: string;
  basePrice: number;
};

export default function DesignEditor() {
  const router = useRouter();
  const canvasElementRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<Canvas | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef(0);
  const restoringRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [editingDesignId, setEditingDesignId] = useState<string | null>(null);

  const [selectedProduct, setSelectedProduct] =
  useState<SelectedProduct | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<
  Record<string, string>
>({});

const [quantity, setQuantity] = useState(1);
  const [background, setBackground] = useState("#ffffff");
  const [message, setMessage] = useState("Editor ready.");
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [fontFamily, setFontFamily] = useState("Arial");
  const [fontSize, setFontSize] = useState(36);
  const [textColor, setTextColor] = useState("#111827");

  const [printWidth, setPrintWidth] = useState(3.5);
const [printHeight, setPrintHeight] = useState(2);
const [printUnit, setPrintUnit] = useState<"in" | "cm" | "mm">("in");
const [bleed, setBleed] = useState(0.125);
const [safeMargin, setSafeMargin] = useState(0.125);

const [showGuides, setShowGuides] = useState(true);

  const updateHistoryButtons = useCallback(() => {
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(
      historyIndexRef.current < historyRef.current.length - 1
    );
  }, []);

  const saveHistory = useCallback(() => {
    const canvas = fabricCanvasRef.current!;

    if (!canvas || restoringRef.current) return;

    const snapshot = JSON.stringify(canvas.toJSON());

    if (historyRef.current[historyIndexRef.current] === snapshot) {
      return;
    }

    historyRef.current = historyRef.current.slice(
      0,
      historyIndexRef.current + 1
    );

    historyRef.current.push(snapshot);
    historyIndexRef.current = historyRef.current.length - 1;

    updateHistoryButtons();
  }, [updateHistoryButtons]);

  useEffect(() => {
    let canvas: Canvas | null = null;
    let mounted = true;

    const initializeEditor = async () => {
      try {
        const fabric = await import("fabric");
        

        if (!canvasElementRef.current || !mounted) return;

        canvas = new fabric.Canvas(canvasElementRef.current, {
          width: 900,
          height: 514,
          backgroundColor: "#ffffff",
          preserveObjectStacking: true,
        });

        fabricCanvasRef.current = canvas;

        historyRef.current = [JSON.stringify(canvas.toJSON())];
        historyIndexRef.current = 0;

        canvas.on("object:added", saveHistory);
        canvas.on("object:modified", saveHistory);
        canvas.on("object:removed", saveHistory);

        if (mounted) setReady(true);
      } catch (error) {
        console.error(error);
        setMessage("Unable to initialize editor.");
      }
    };

    initializeEditor();

    return () => {
      mounted = false;
      if (canvas) canvas.dispose();
      fabricCanvasRef.current = null;
    };
  }, [saveHistory]);
useEffect(() => {
  const loadEditorData = async () => {
    const params = new URLSearchParams(window.location.search);
    const designId = params.get("design");
    const slug = params.get("product");
    const templateId = params.get("template");

    try {
      // If opening an existing saved design
      if (designId) {
        const token = localStorage.getItem("authToken");

        if (!token) {
          setMessage("Please log in to edit your design.");
          return;
        }

        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: `
              query MyDesigns {
                myDesigns {
                  id
                  designName
                  productId
                  productName
                  editorData
                  canvas {
                    width
                    height
                    unit
                  }printSettings {
  dpi
  bleed
  safeMargin
}
selectedOptions {
  key
  value
}
quantity
                }
              }
            `,
          }),
          cache: "no-store",
        });

        const result = await response.json();

        if (result.errors) {
          throw new Error(result.errors[0].message);
        }

        const savedDesigns = result.data?.myDesigns as SavedDesign[] | undefined;
        const design = savedDesigns?.find((item) => item.id === designId);

        if (!design) {
          setMessage("Saved design not found.");
          return;
        }

        setEditingDesignId(design.id);
        const restoredOptions: Record<string, string> = {};

(design.selectedOptions || []).forEach((option) => {
  restoredOptions[option.key] = option.value;
});

setSelectedOptions(restoredOptions);
setQuantity(design.quantity || 1);
const productResponse = await fetch(API_URL, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    query: `
      query Product($id: ID!) {
        product(id: $id) {
          id
          name
          slug
          basePrice
        }
      }
    `,
    variables: {
      id: design.productId,
    },
  }),
  cache: "no-store",
});

const productResult = await productResponse.json();

if (productResult.errors || !productResult.data?.product) {
  throw new Error("Unable to load product details.");
}

setSelectedProduct(productResult.data.product);

        setPrintWidth(design.canvas?.width ?? 3.5);
        setPrintHeight(design.canvas?.height ?? 2);
        setPrintUnit(
          (design.canvas?.unit === "cm" || design.canvas?.unit === "mm") ? design.canvas.unit : "in"
        );

        setBleed(design.printSettings?.bleed ?? 0.125);
        setSafeMargin(design.printSettings?.safeMargin ?? 0.125);

        // Wait until Fabric canvas is initialized.
        const waitForCanvas = () =>
          new Promise<void>((resolve) => {
            const check = () => {
              if (fabricCanvasRef.current) {
                resolve();
              } else {
                requestAnimationFrame(check);
              }
            };
            check();
          });

        await waitForCanvas();

        const canvas = fabricCanvasRef.current!;

        restoringRef.current = true;

        try {
          await canvas.loadFromJSON(
            JSON.parse(design.editorData ?? "{}")
          );

          canvas.renderAll();

          canvas.calcOffset();
canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
canvas.requestRenderAll();

          historyRef.current = [JSON.stringify(canvas.toJSON())];
          historyIndexRef.current = 0;
          updateHistoryButtons();
        } finally {
          restoringRef.current = false;
        }

        setMessage("Saved design loaded successfully. You can edit it now.");
        return;
      }

     // If opening a new design using a product slug
if (!slug) return;

const rawOptions = params.get("options");
const requestedQuantity = Number(params.get("quantity") || 1);

let parsedOptions: Record<string, string> = {};

try {
  parsedOptions = rawOptions ? JSON.parse(rawOptions) : {};
} catch {
  setMessage("Invalid product customization details.");
  return;
}

if (
  !Number.isInteger(requestedQuantity) ||
  requestedQuantity < 1
) {
  setMessage("Invalid product quantity.");
  return;
}

setSelectedOptions(parsedOptions);
setQuantity(requestedQuantity);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            query ProductBySlug($slug: String!) {
              productBySlug(slug: $slug) {
                id
                name
                slug
                basePrice
              }
            }
          `,
          variables: { slug },
        }),
        cache: "no-store",
      });

      const result = await response.json();

      if (result.errors || !result.data?.productBySlug) {
        setMessage("Unable to load selected product.");
        return;
      }

           setSelectedProduct(result.data.productBySlug);

      if (templateId) {
        const waitForCanvas = () =>
          new Promise<void>((resolve) => {
            const check = () => {
              if (fabricCanvasRef.current) {
                resolve();
              } else {
                requestAnimationFrame(check);
              }
            };
            check();
          });

        await waitForCanvas();

        const canvas = fabricCanvasRef.current!;
        console.log("Canvas dimensions:", canvas.getWidth(), canvas.getHeight());
console.log("Viewport transform:", canvas.viewportTransform);
console.log("Zoom:", canvas.getZoom());
        const { Rect, IText } = await import("fabric");

        const templateStyles: Record<string, TemplateStyle> = {
          modern: {
            background: "#f8fafc",
            accent: "#2563eb",
            subtitle: "CREATIVE PROFESSIONAL",
          },
          elegant: {
            background: "#1f2937",
            accent: "#d6b56d",
            subtitle: "BUSINESS & CONSULTING",
          },
          creative: {
            background: "#fff7ed",
            accent: "#ea580c",
            subtitle: "DESIGN • CREATE • INSPIRE",
          },
          professional: {
            background: "#eff6ff",
            accent: "#1d4ed8",
            subtitle: "BUSINESS PROFESSIONAL",
          },
          classic: {
            background: "#ffffff",
            accent: "#111827",
            subtitle: "QUALITY • TRUST • SERVICE",
          },
          nature: {
            background: "#ecfdf5",
            accent: "#047857",
            subtitle: "GROW WITH CONFIDENCE",
          },
        };

        const style = templateStyles[templateId];
        console.log("Selected template:", templateId, style);

        if (style) {
          restoringRef.current = true;

          try {
            canvas.clear();
            canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
canvas.setZoom(1);
            canvas.backgroundColor = style.background;

            canvas.add(
       new Rect({
  left: 40,
  top: 40,
  width: 820,
  height: 434,
  originX: "left",
  originY: "top",
  fill: "transparent",
  stroke: style.accent,
  strokeWidth: 3,
})
            );

            canvas.add(
        new Rect({
  left: 80,
  top: 110,
  width: 100,
  height: 8,
  originX: "left",
  originY: "top",
  fill: style.accent,
})
            );

          canvas.add(new IText("YOUR NAME", {
  left: 80,
  top: 160,
  originX: "left",
  originY: "top",
  fontSize: 55,
  fontWeight: "bold",
  fill: style.accent,
}));
            canvas.add(
  new IText(style.subtitle, {
    left: 80,
    top: 245,
    originX: "left",
    originY: "top",
    fontSize: 24,
    fill: style.accent,
  })
);

            canvas.add(
              new Rect({
  left: 80,
  top: 310,
  width: 740,
  height: 2,
  originX: "left",
  originY: "top",
  fill: style.accent,
})
            );
canvas.add(
  new IText("+91 98765 43210  |  your@email.com", {
    left: 80,
    top: 340,
    originX: "left",
    originY: "top",
    fontSize: 18,
    fill: style.accent,
  })
);

            console.table(
  canvas.getObjects().map((obj) => ({
    text: (obj as FabricObject & { text?: string }).text || "",
    type: obj.type,
    left: obj.left,
    top: obj.top,
    width: obj.width,
    height: obj.height,
    scaleX: obj.scaleX,
    scaleY: obj.scaleY,
  }))
);

            canvas.renderAll();

            console.log("Canvas element:", canvas.lowerCanvasEl.getBoundingClientRect());
console.log("Canvas parent:", canvas.lowerCanvasEl.parentElement?.getBoundingClientRect());
console.log("YOUR NAME bounds:", canvas.getObjects()[2].getBoundingRect());

            historyRef.current = [JSON.stringify(canvas.toJSON())];
           historyIndexRef.current = 0;
            updateHistoryButtons();

            setBackground(style.background);
          } finally {
            restoringRef.current = false;
          }

          setMessage("Template loaded successfully. You can customize it now.");
        }
      } else {
        setMessage("Selected product loaded successfully.");
      }
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to load design."
      );
    }
  };

  loadEditorData();
}, [updateHistoryButtons]);

  const undo = async () => {
    const canvas = fabricCanvasRef.current!;

    if (!canvas || historyIndexRef.current <= 0) return;

    historyIndexRef.current--;

    restoringRef.current = true;

    try {
      await canvas.loadFromJSON(
        JSON.parse(historyRef.current[historyIndexRef.current])
      );
      canvas.renderAll();
    } finally {
      restoringRef.current = false;
    }

    updateHistoryButtons();
    setMessage("Last action undone.");
  };

  const redo = async () => {
    const canvas = fabricCanvasRef.current!;

    if (
      !canvas ||
      historyIndexRef.current >= historyRef.current.length - 1
    ) {
      return;
    }

    historyIndexRef.current++;

    restoringRef.current = true;

    try {
      await canvas.loadFromJSON(
        JSON.parse(historyRef.current[historyIndexRef.current])
      );
      canvas.renderAll();
    } finally {
      restoringRef.current = false;
    }

    updateHistoryButtons();
    setMessage("Action restored.");
  };

  const addText = async () => {
    const fabric = await import("fabric");
    const canvas = fabricCanvasRef.current!;

    if (!canvas) return;

    const text = new fabric.IText("Your Text", {
      left: 100,
      top: 100,
      fontSize,
      fill: textColor,
      fontFamily,
    });

    canvas.add(text);
    canvas.setActiveObject(text);
    canvas.renderAll();

    setMessage("Text added. Double-click to edit.");
  };

  const addRectangle = async () => {
  const fabric = await import("fabric");
  const canvas = fabricCanvasRef.current!;

  if (!canvas) return;

  const rectangle = new fabric.Rect({
    left: 150,
    top: 150,
    width: 200,
    height: 100,
    fill: "#60a5fa",
    stroke: "#2563eb",
    strokeWidth: 2,
    rx: 5,
    ry: 5,
  });

  canvas.add(rectangle);
  canvas.setActiveObject(rectangle);
  canvas.renderAll();

  saveHistory();
  setMessage("Rectangle added successfully.");
};

const addCircle = async () => {
  const fabric = await import("fabric");
  const canvas = fabricCanvasRef.current!;

  if (!canvas) return;

  const circle = new fabric.Circle({
    left: 200,
    top: 150,
    radius: 50,
    fill: "#fbbf24",
    stroke: "#d97706",
    strokeWidth: 2,
  });

  canvas.add(circle);
  canvas.setActiveObject(circle);
  canvas.renderAll();

  saveHistory();
  setMessage("Circle added successfully.");
};

const addLine = async () => {
  const fabric = await import("fabric");
  const canvas = fabricCanvasRef.current!;

  if (!canvas) return;

  const line = new fabric.Line([100, 100, 350, 100], {
    stroke: "#111827",
    strokeWidth: 3,
    selectable: true,
    evented: true,
  });

  canvas.add(line);
  canvas.setActiveObject(line);
  canvas.renderAll();

  saveHistory();
  setMessage("Line added successfully.");
};

const uploadImage = async (
  event: React.ChangeEvent<HTMLInputElement>
) => {
  const file = event.target.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    setMessage("Please select an image.");
    return;
  }

  // Base64 increases image size, so keep uploads small.
  if (file.size > 3 * 1024 * 1024) {
    setMessage("Image must be smaller than 3 MB.");
    event.target.value = "";
    return;
  }

  const fabric = await import("fabric");
  const canvas = fabricCanvasRef.current!;

  if (!canvas) return;

  try {
    // Convert the image into permanent Base64 data.
    const imageData = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("Unable to read image."));
        }
      };

      reader.onerror = () => reject(new Error("Image reading failed."));
      reader.readAsDataURL(file);
    });

    // Load the permanent image data into Fabric.
    const image = await fabric.FabricImage.fromURL(imageData);

    image.scaleToWidth(Math.min(350, image.width || 350));

    image.set({
      left: 100,
      top: 100,
      cornerColor: "#2563eb",
      transparentCorners: false,
    });

    canvas.add(image);
    canvas.setActiveObject(image);
    canvas.renderAll();

    saveHistory();

    setMessage("Image uploaded successfully.");
  } catch (error) {
    console.error(error);
    setMessage("Unable to load image.");
  } finally {
    event.target.value = "";
  }
};

const applyShapeSetting = (property: string, value: string | number | boolean) => {
  const canvas = fabricCanvasRef.current!;
  const selected = canvas?.getActiveObject();

  if (!canvas || !selected) {
    setMessage("Select a shape first.");
    return;
  }

  const selectedType = String(
    selected.type || selected.constructor?.name || ""
  ).toLowerCase();

  if (!["rect", "circle", "line"].includes(selectedType)) {
    setMessage("Select a rectangle, circle or line.");
    return;
  }

  if (property === "fill" && selectedType === "line") {
    setMessage("Fill colour is not available for lines.");
    return;
  }

  selected.set(property, value);
  selected.setCoords();

  canvas.renderAll();
  saveHistory();

  setMessage("Shape settings updated.");
};

const applyTextSetting = (property: string, value: string | number | boolean) => {
  const canvas = fabricCanvasRef.current!;
  const selected = canvas?.getActiveObject();

  if (!canvas || !selected) {
    setMessage("Select a text object first.");
    return;
  }

  const selectedType = String(
    selected.type || selected.constructor?.name || ""
  ).toLowerCase();

  if (
    !["textbox", "i-text", "text", "itext", "textbox"].includes(
      selectedType
    )
  ) {
    setMessage("Select a text object first.");
    return;
  }

  selected.set(property, value);
  selected.setCoords();

  canvas.renderAll();
  saveHistory();

  setMessage("Text settings updated.");
};

const applyShapeShadow = async (blur: number) => {
  const canvas = fabricCanvasRef.current!;
  const selected = canvas?.getActiveObject();

  if (!canvas || !selected) {
    setMessage("Select a shape first.");
    return;
  }

  const selectedType = String(
    selected.type || selected.constructor?.name || ""
  ).toLowerCase();

  if (!["rect", "circle", "line"].includes(selectedType)) {
    setMessage("Select a shape first.");
    return;
  }

  const { Shadow } = await import("fabric");

  selected.set(
    "shadow",
    blur === 0
      ? null
      : new Shadow({
          color: "rgba(0, 0, 0, 0.35)",
          blur,
          offsetX: 5,
          offsetY: 5,
        })
  );

  selected.setCoords();
  canvas.renderAll();
  saveHistory();

  setMessage("Shape shadow updated.");
};


  const changeBackground = (color: string) => {
    const canvas = fabricCanvasRef.current!;
    if (!canvas) return;

    canvas.backgroundColor = color;
    canvas.renderAll();
    setBackground(color);
    saveHistory();
  };

  const duplicateShape = async () => {
  const canvas = fabricCanvasRef.current!;
  const selected = canvas?.getActiveObject();

  if (!canvas || !selected) {
    setMessage("Select an object first.");
    return;
  }

  try {
    const clonedObject = await selected.clone();

    clonedObject.set({
      left: (selected.left || 0) + 20,
      top: (selected.top || 0) + 20,
    });

    canvas.add(clonedObject);
    canvas.setActiveObject(clonedObject);
    clonedObject.setCoords();

    canvas.renderAll();
    saveHistory();

    setMessage("Object duplicated successfully.");
  } catch {
    setMessage("Unable to duplicate object.");
  }
};

  const deleteSelected = () => {
    const canvas = fabricCanvasRef.current!;
    if (!canvas) return;

    const selected = canvas.getActiveObject();

    if (!selected) {
      setMessage("Select an object first.");
      return;
    }

    restoringRef.current = true;

    if (selected instanceof ActiveSelection) {
      selected.forEachObject((object) => canvas.remove(object));
    } else {
      canvas.remove(selected);
    }

    canvas.discardActiveObject();
    canvas.renderAll();

    restoringRef.current = false;
    saveHistory();

    setMessage("Selected object deleted.");
  };

 const groupSelected = async () => {
  const canvas = fabricCanvasRef.current!;
  const selected = canvas?.getActiveObject();

  if (!canvas || !selected) {
    setMessage("Select multiple objects first.");
    return;
  }

  const selectedType = String(
    selected.type || selected.constructor?.name || ""
  ).toLowerCase();

  if (!(selected instanceof ActiveSelection)) {
    setMessage("Select at least two objects using Shift + Click.");
    return;
  }

  try {
    const objects = selected.getObjects();

    canvas.discardActiveObject();

    const group = new Group(objects);

    canvas.remove(...objects);
    canvas.add(group);
    canvas.setActiveObject(group);

    canvas.renderAll();
    saveHistory();

    setMessage("Objects grouped successfully.");
  } catch (error) {
    console.error("Grouping error:", error);
    setMessage("Unable to group objects.");
  }
};
const flipObject = (direction: "horizontal" | "vertical") => {
  const canvas = fabricCanvasRef.current!;
  const selected = canvas?.getActiveObject();

  if (!canvas || !selected) {
    setMessage("Select an object first.");
    return;
  }

  if (direction === "horizontal") {
    selected.set("flipX", !selected.flipX);
  } else {
    selected.set("flipY", !selected.flipY);
  }

  selected.set("dirty", true);
  selected.setCoords();

  console.log("Object type:", selected.type);
console.log("Flip X:", selected.flipX);
console.log("Flip Y:", selected.flipY);
console.log("Transform:", selected.calcTransformMatrix());

  canvas.requestRenderAll();

  saveHistory();

  setMessage(
    direction === "horizontal"
      ? "Horizontal flip applied."
      : "Vertical flip applied."
  );
};

const ungroupSelected = () => {
  const canvas = fabricCanvasRef.current!;
  const selected = canvas?.getActiveObject();

  if (!canvas || !selected) {
    setMessage("Select a grouped object first.");
    return;
  }

  const selectedType = String(
    selected.type || selected.constructor?.name || ""
  ).toLowerCase();

  if (!(selected instanceof Group)) {
    setMessage("Select a grouped object first.");
    return;
  }

  const objects = selected.getObjects();

  canvas.remove(selected);

  objects.forEach((object) => {
    canvas.add(object);
  });

  canvas.discardActiveObject();
  canvas.renderAll();
  saveHistory();

  setMessage("Objects ungrouped successfully.");
};


  const alignObject = (
  alignment: "left" | "center" | "right" | "top" | "middle" | "bottom"
) => {
  const canvas = fabricCanvasRef.current!;
  const selected = canvas?.getActiveObject();

  if (!canvas || !selected) {
    setMessage("Select an object first.");
    return;
  }

  const bounds = selected.getBoundingRect();

  let left = selected.left || 0;
  let top = selected.top || 0;

  if (alignment === "left") {
    left -= bounds.left;
  } else if (alignment === "center") {
    left += (canvas.getWidth() - bounds.width) / 2 - bounds.left;
  } else if (alignment === "right") {
    left += canvas.getWidth() - bounds.width - bounds.left;
  } else if (alignment === "top") {
    top -= bounds.top;
  } else if (alignment === "middle") {
    top += (canvas.getHeight() - bounds.height) / 2 - bounds.top;
  } else if (alignment === "bottom") {
    top += canvas.getHeight() - bounds.height - bounds.top;
  }

  selected.set({ left, top });
  selected.setCoords();

  canvas.renderAll();
  saveHistory();

  setMessage("Object aligned successfully.");
};

  const toggleObjectLock = () => {
  const canvas = fabricCanvasRef.current!;
  const selected = canvas?.getActiveObject();

  if (!canvas || !selected) {
    setMessage("Select an object first.");
    return;
  }

  const isLocked = selected.lockMovementX === true;

  selected.set({
    lockMovementX: !isLocked,
    lockMovementY: !isLocked,
    lockScalingX: !isLocked,
    lockScalingY: !isLocked,
    lockRotation: !isLocked,
  });

  canvas.renderAll();
  saveHistory();

  setMessage(
    isLocked ? "Object unlocked." : "Object locked."
  );
};

const bringForward = () => {
  const canvas = fabricCanvasRef.current!;
  const selected = canvas?.getActiveObject();

  if (!canvas || !selected) {
    setMessage("Select an object first.");
    return;
  }

  canvas.bringObjectToFront(selected);
  canvas.renderAll();
  saveHistory();
  setMessage("Object moved to front.");
};

const sendBackward = () => {
  const canvas = fabricCanvasRef.current!;
  const selected = canvas?.getActiveObject();

  if (!canvas || !selected) {
    setMessage("Select an object first.");
    return;
  }

  canvas.sendObjectToBack(selected);
  canvas.renderAll();
  saveHistory();
  setMessage("Object moved to back.");
};


const updatePrintSize = (
  width: number,
  height: number,
  unit: "in" | "cm" | "mm"
) => {
  if (width <= 0 || height <= 0) {
    setMessage("Print dimensions must be greater than zero.");
    return;
  }

  setPrintWidth(width);
  setPrintHeight(height);
  setPrintUnit(unit);

  const toInches = (value: number) => {
    if (unit === "cm") return value / 2.54;
    if (unit === "mm") return value / 25.4;
    return value;
  };

  const widthInches = toInches(width);
  const heightInches = toInches(height);

  const previewWidth = 900;
  const previewHeight = Math.round(
    previewWidth * (heightInches / widthInches)
  );

  const canvas = fabricCanvasRef.current!;

  if (canvas) {
    canvas.setDimensions({
      width: previewWidth,
      height: previewHeight,
    });

    canvas.renderAll();
    saveHistory();
  }

  setMessage("Print size updated.");
};

const downloadPNG = async () => {
  const canvas = fabricCanvasRef.current!;

  if (!canvas) return;

  try {
    // Convert the selected print size into inches.
    const widthInches =
      printUnit === "in"
        ? printWidth
        : printUnit === "cm"
        ? printWidth / 2.54
        : printWidth / 25.4;

    const heightInches =
      printUnit === "in"
        ? printHeight
        : printUnit === "cm"
        ? printHeight / 2.54
        : printHeight / 25.4;

    // Calculate 300-DPI trim dimensions.
    const trimWidth = Math.round(widthInches * 300);
    const trimHeight = Math.round(heightInches * 300);
    const bleedPixels = Math.round(bleed * 300);

    const finalWidth = trimWidth + bleedPixels * 2;
    const finalHeight = trimHeight + bleedPixels * 2;

    if (
      !Number.isFinite(finalWidth) ||
      !Number.isFinite(finalHeight) ||
      finalWidth <= 0 ||
      finalHeight <= 0 ||
      finalWidth > 12000 ||
      finalHeight > 12000 ||
      finalWidth * finalHeight > 50000000
    ) {
      setMessage("Print size is too large. Please reduce the dimensions.");
      return;
    }

    // Render the design at 300-DPI trim resolution.
    const scale = trimWidth / canvas.getWidth();

    const sourceImage = new Image();
    sourceImage.src = canvas.toDataURL({
      format: "png",
      multiplier: scale,
    });

    await sourceImage.decode();

    // Create the final canvas with bleed.
    const outputCanvas = document.createElement("canvas");
    outputCanvas.width = finalWidth;
    outputCanvas.height = finalHeight;

    const context = outputCanvas.getContext("2d");

    if (!context) {
      throw new Error("Unable to create export canvas.");
    }

    // Draw the main artwork.
    context.drawImage(
      sourceImage,
      bleedPixels,
      bleedPixels,
      trimWidth,
      trimHeight
    );

    // Extend the edge pixels into the bleed area.
    if (bleedPixels > 0) {
      context.drawImage(
        sourceImage, 0, 0, trimWidth, 1,
        bleedPixels, 0, trimWidth, bleedPixels
      );

      context.drawImage(
        sourceImage, 0, trimHeight - 1, trimWidth, 1,
        bleedPixels, bleedPixels + trimHeight, trimWidth, bleedPixels
      );

      context.drawImage(
        sourceImage, 0, 0, 1, trimHeight,
        0, bleedPixels, bleedPixels, trimHeight
      );

      context.drawImage(
        sourceImage, trimWidth - 1, 0, 1, trimHeight,
        bleedPixels + trimWidth, bleedPixels, bleedPixels, trimHeight
      );

      // Extend the four corners.
      context.drawImage(
        sourceImage, 0, 0, 1, 1,
        0, 0, bleedPixels, bleedPixels
      );

      context.drawImage(
        sourceImage, trimWidth - 1, 0, 1, 1,
        bleedPixels + trimWidth, 0, bleedPixels, bleedPixels
      );

      context.drawImage(
        sourceImage, 0, trimHeight - 1, 1, 1,
        0, bleedPixels + trimHeight, bleedPixels, bleedPixels
      );

      context.drawImage(
        sourceImage, trimWidth - 1, trimHeight - 1, 1, 1,
        bleedPixels + trimWidth,
        bleedPixels + trimHeight,
        bleedPixels,
        bleedPixels
      );
    }

    // Convert the canvas into a PNG file.
    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      outputCanvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("PNG export failed."));
      }, "image/png");
    });

    // Add 300-DPI resolution metadata to the PNG.
    const addDpiMetadata = async (blob: Blob) => {
      const original = new Uint8Array(await blob.arrayBuffer());

      const chunk = new Uint8Array(21);
      const view = new DataView(chunk.buffer);

      view.setUint32(0, 9);
      chunk.set([112, 72, 89, 115], 4); // pHYs

      view.setUint32(8, 11811);
      view.setUint32(12, 11811);
      chunk[16] = 1;

      let crc = 0xffffffff;

      for (let i = 4; i < 17; i++) {
        crc ^= chunk[i];

        for (let j = 0; j < 8; j++) {
          crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
        }
      }

      view.setUint32(17, (crc ^ 0xffffffff) >>> 0);

      const combined = new Uint8Array(original.length + chunk.length);
      combined.set(original.slice(0, 33), 0);
      combined.set(chunk, 33);
      combined.set(original.slice(33), 54);

      return new Blob([combined.buffer], { type: "image/png" });
    };

    const finalBlob = await addDpiMetadata(pngBlob);

    const url = URL.createObjectURL(finalBlob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "my-design-300dpi.png";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setMessage(
      `PNG exported at 300 DPI: ${finalWidth} × ${finalHeight} pixels, including bleed.`
    );
  } catch (error) {
    console.error(error);
    setMessage("Unable to export PNG. Please try again.");
  }
};


const saveDesignToDatabase = async () => {
  const canvas = fabricCanvasRef.current!;

  if (!canvas) {
    setMessage("Design canvas is not ready.");
    return;
  }

  if (!selectedProduct) {
    setMessage("Please select a product first.");
    return;
  }

  const token = localStorage.getItem("authToken");

  if (!token) {
    setMessage("Please log in before saving your design.");
    return;
  }

  try {
    // Get editable design data.
    const canvasData = canvas.toObject();

    console.log(
      "IMAGE SOURCE BEFORE SAVING:",
      canvasData.objects?.map((object: { src?: string }) => (object as { src?: string }).src)
    );

    const objectCount = canvas.getObjects().length;

    console.log("Objects before saving:", objectCount);
    console.log("Canvas data before saving:", canvasData);

    if (objectCount === 0) {
      setMessage(
        "Your design is empty. Please add text or an image first."
      );
      return;
    }

    const editorData = JSON.stringify(canvasData);

    // Generate a compressed JPEG preview.
    const previewImageUrl = canvas.toDataURL({
      format: "jpeg",
      quality: 0.6,
      multiplier: 0.5,
    });

    // Send design and preview to the backend.
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        query: `
          mutation SaveDesign($input: SaveDesignInput!) {
            saveDesign(input: $input) {
              id
              designName
              status
              productId
              previewImageUrl
            }
          }
        `,
        variables: {
          input: {
            id: editingDesignId || undefined,
            productId: selectedProduct.id,
            previewImageUrl,
            designName: selectedProduct.name + " Design",
            canvas: {
              width: printWidth,
              height: printHeight,
              unit: printUnit === "in" ? "inch" : printUnit,
            },
            editorData,
           printSettings: {
  dpi: 300,
  bleed,
  safeMargin,
},
selectedOptions: Object.entries(selectedOptions).map(
  ([key, value]) => ({
    key,
    value,
  })
),
quantity,
status: "draft",
          },
        },
      }),
    });

    const result = await response.json();

    if (result.errors || !result.data?.saveDesign) {
      console.error("Save error:", result.errors);
      setMessage(
        result.errors?.[0]?.message || "Unable to save design."
      );
      return;
    }
    setEditingDesignId(result.data.saveDesign.id);

    console.log("Saved design:", result.data.saveDesign);
    console.log(
      "Saved preview:",
      result.data.saveDesign.previewImageUrl
    );

    setMessage("Design saved successfully to your account!");
  } catch (error) {
    console.error("Save design error:", error);
    setMessage("Unable to save design. Please try again.");
  }
};
const continueToCart = () => {
  if (!editingDesignId || !selectedProduct) {
    setMessage("Please save your design first.");
    return;
  }

  const params = new URLSearchParams({
    design: editingDesignId,
    options: JSON.stringify(selectedOptions),
    quantity: String(quantity),
  });

  router.push(`/products/${selectedProduct.slug}?${params.toString()}`);
};


  const downloadEditableDesign = () => {
    const canvas = fabricCanvasRef.current!;
    if (!canvas) return;

    const designData = {
      canvas: {
       width: 900,
height: 514,
        unit: "px",
      },
      background,
      editorData: canvas.toJSON(),
    };

    const blob = new Blob(
      [JSON.stringify(designData, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "my-editable-design.json";
    link.click();

    URL.revokeObjectURL(url);
    setMessage("Editable design downloaded.");
  };

  const convertUnit = (
  value: number,
  from: "in" | "cm" | "mm",
  to: "in" | "cm" | "mm"
) => {
  const inches =
    from === "in" ? value :
    from === "cm" ? value / 2.54 :
    value / 25.4;

  return to === "in" ? inches :
    to === "cm" ? inches * 2.54 :
    inches * 25.4;
};

const changePrintUnit = (newUnit: "in" | "cm" | "mm") => {
  setPrintWidth(convertUnit(printWidth, printUnit, newUnit));
  setPrintHeight(convertUnit(printHeight, printUnit, newUnit));
  setPrintUnit(newUnit);
};

const widthInches =
  printUnit === "in"
    ? printWidth
    : printUnit === "cm"
    ? printWidth / 2.54
    : printWidth / 25.4;

const bleedPreviewPixels = (bleed / widthInches) * 900;
const safePreviewPixels = (safeMargin / widthInches) * 900;

  return (
    <main className="min-h-screen bg-slate-100 p-4 text-slate-900 md:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6">
          <h1 className="text-3xl font-bold">
            Custom Design Editor
          </h1>
          <p className="mt-2 text-slate-600">
            Create and customize your print designs.
          </p>
        </header>
{selectedProduct && (
  <section className="mb-6 rounded-xl bg-white p-5 shadow-sm">
    <p className="text-sm font-medium text-blue-600">
      Selected Product
    </p>

    <h2 className="mt-1 text-xl font-bold">
      {selectedProduct.name}
    </h2>

    <p className="mt-1 text-gray-600">
      Product Price: ₹{selectedProduct.basePrice.toFixed(2)}
    </p>

    <p className="text-sm text-gray-500">
      Product Slug: {selectedProduct.slug}
    </p>

    <hr className="my-4" />

    <h3 className="font-semibold">Your Customizations</h3>

    <div className="mt-2 space-y-2 text-sm">
      {Object.entries(selectedOptions).length > 0 ? (
        Object.entries(selectedOptions).map(([key, value]) => (
          <p key={key}>
            <span className="font-medium">{key}:</span>{" "}
            {value}
          </p>
        ))
      ) : (
        <p className="text-gray-500">
          No customization options selected.
        </p>
      )}
    </div>

    <p className="mt-3 text-sm">
      <span className="font-medium">Quantity:</span> {quantity}
    </p>
  </section>
)}

        <section className="mb-5 flex flex-wrap gap-3 rounded-xl bg-white p-4 shadow-sm">
          <button onClick={addText} disabled={!ready} className="rounded-lg bg-blue-600 px-4 py-2 text-white">
            Add Text
          </button>

          <button
  onClick={addRectangle}
  disabled={!ready}
  className="rounded-lg bg-indigo-600 px-4 py-2 text-white"
>
  Add Rectangle
</button>

<button
  onClick={addCircle}
  disabled={!ready}
  className="rounded-lg bg-purple-600 px-4 py-2 text-white"
>
  Add Circle
</button>

<button
  onClick={addLine}
  disabled={!ready}
  className="rounded-lg bg-emerald-600 px-4 py-2 text-white"
>
  Add Line
</button>

<button
  onClick={duplicateShape}
  disabled={!ready}
  className="rounded-lg bg-purple-600 px-4 py-2 text-white"
>
  Duplicate
</button>

          <button onClick={() => fileInputRef.current?.click()} disabled={!ready} className="rounded-lg bg-blue-600 px-4 py-2 text-white">
            Upload Image
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={uploadImage}
          />

          <button onClick={undo} disabled={!canUndo} className="rounded-lg border px-4 py-2 disabled:opacity-40">
            Undo
          </button>

          <button onClick={redo} disabled={!canRedo} className="rounded-lg border px-4 py-2 disabled:opacity-40">
            Redo
          </button>

          <button onClick={deleteSelected} disabled={!ready} className="rounded-lg bg-red-600 px-4 py-2 text-white">
            Delete
          </button>

          <button onClick={downloadPNG} disabled={!ready} className="rounded-lg bg-green-600 px-4 py-2 text-white">
            Download PNG
          </button>
<button
  onClick={downloadEditableDesign}
  disabled={!ready}
  className="rounded-lg border px-4 py-2"
>
  Save Editable JSON
</button>

<button
  onClick={saveDesignToDatabase}
  disabled={!ready || !selectedProduct}
  className="rounded-lg bg-blue-600 px-4 py-2 text-white"
>
  Save Design
</button>

{editingDesignId && (
  <button
    onClick={continueToCart}
    className="rounded-lg bg-green-600 px-4 py-2 text-white"
  >
    Continue to Cart
  </button>
)}
        </section>

        <section className="grid gap-6 lg:grid-cols-[1fr_280px]">
          <div className="min-w-0 rounded-xl bg-white p-4 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">Design Canvas</h2>
<div className="overflow-auto rounded-lg border border-dashed bg-slate-50 p-3">
 <div
  className="mx-auto flex w-fit justify-center"
  style={{ zoom: 0.65 }}
>
    <div
      className="relative"
      style={{
        padding: showGuides ? `${bleedPreviewPixels}px` : "0px",
        background: showGuides ? "#fed7aa" : "transparent",
        border: showGuides ? "2px dashed #ea580c" : "none",
      }}
    >
    <div className="relative bg-white">
  <canvas ref={canvasElementRef} />

        {showGuides && ready && (
          <div
            className="pointer-events-none absolute border-2 border-dashed border-red-500"
            style={{
              inset: `${safePreviewPixels}px`,
            }}
          />
        )}
      </div>
    </div>
  </div>
</div>

            <p className="mt-3 text-sm text-slate-500">
              Select an object to move, resize or rotate it.
              Double-click text to edit.
            </p>
          </div>

          <aside className="h-fit space-y-5 rounded-xl bg-white p-5 shadow-sm">

            <div>
  <h2 className="mb-3 text-lg font-semibold">Print Settings</h2>

  <label className="mb-1 block text-sm">Measurement Unit</label>
  <select
    value={printUnit}
    onChange={(event) =>
      changePrintUnit(event.target.value as "in" | "cm" | "mm")
    }
    className="w-full rounded-lg border p-2"
  >
    <option value="in">Inches</option>
    <option value="cm">Centimetres</option>
    <option value="mm">Millimetres</option>
  </select>

  <label className="mb-1 mt-3 block text-sm">Print Width</label>
  <input
    type="number"
    min="0.1"
    step="0.1"
    value={Number(printWidth.toFixed(2))}
    onChange={(event) =>
      updatePrintSize(Number(event.target.value), printHeight, printUnit)
    }
    className="w-full rounded-lg border p-2"
  />

  <label className="mb-1 mt-3 block text-sm">Print Height</label>
  <input
    type="number"
    min="0.1"
    step="0.1"
    value={Number(printHeight.toFixed(2))}
    onChange={(event) =>
      updatePrintSize(printWidth, Number(event.target.value), printUnit)
    }
    className="w-full rounded-lg border p-2"
  />

  <p className="mt-3 text-sm text-slate-500">
    Default business card: 3.5 × 2 inches
  </p>
</div>

<hr />

<hr className="my-4" />

<h3 className="mb-3 font-semibold">Bleed & Safe Margins</h3>

<label className="mb-1 block text-sm">
  Bleed (inches)
</label>
<input
  type="number"
  min="0"
  max="1"
  step="0.01"
  value={bleed}
  onChange={(event) => setBleed(Number(event.target.value))}
  className="w-full rounded-lg border p-2"
/>

<label className="mb-1 mt-3 block text-sm">
  Safe Margin (inches)
</label>
<input
  type="number"
  min="0"
  max="1"
  step="0.01"
  value={safeMargin}
  onChange={(event) => setSafeMargin(Number(event.target.value))}
  className="w-full rounded-lg border p-2"
/>

<label className="mt-3 flex items-center gap-2 text-sm">
  <input
    type="checkbox"
    checked={showGuides}
    onChange={(event) => setShowGuides(event.target.checked)}
  />
  Show margin guides
</label>

<p className="mt-2 text-xs text-slate-500">
  Bleed extends artwork beyond the trim edge. Safe margins keep important
  content away from cutting edges.
</p>
            <div>
              <h2 className="mb-3 text-lg font-semibold">Text Settings</h2>

              <label className="mb-1 block text-sm">Font Family</label>
              <select
                value={fontFamily}
                onChange={(event) => {
                  setFontFamily(event.target.value);
                  applyTextSetting("fontFamily", event.target.value);
                }}
                className="w-full rounded-lg border p-2"
              >
                <option value="Arial">Arial</option>
                <option value="Georgia">Georgia</option>
                <option value="Times New Roman">Times New Roman</option>
                <option value="Verdana">Verdana</option>
                <option value="Courier New">Courier New</option>
              </select>

              <label className="mb-1 mt-3 block text-sm">Font Size</label>
              <input
                type="number"
                min="8"
                max="150"
                value={fontSize}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setFontSize(value);
                  applyTextSetting("fontSize", value);
                }}
                className="w-full rounded-lg border p-2"
              />

              <label className="mb-1 mt-3 block text-sm">Text Colour</label>
              <input
                type="color"
                value={textColor}
                onChange={(event) => {
                  setTextColor(event.target.value);
                  applyTextSetting("fill", event.target.value);
                }}
                className="h-10 w-full"
              />

              
<div className="mt-4 space-y-3">
  <h3 className="font-semibold">Text Formatting</h3>

  <label className="block text-sm">Font Weight</label>
  <select
    defaultValue="normal"
    onChange={(event) =>
      applyTextSetting("fontWeight", event.target.value)
    }
    className="w-full rounded-lg border p-2"
  >
    <option value="normal">Normal</option>
    <option value="bold">Bold</option>
  </select>

  <label className="block text-sm">Font Style</label>
  <select
    defaultValue="normal"
    onChange={(event) =>
      applyTextSetting("fontStyle", event.target.value)
    }
    className="w-full rounded-lg border p-2"
  >
    <option value="normal">Normal</option>
    <option value="italic">Italic</option>
  </select>

  <label className="block text-sm">Text Alignment</label>
  <select
    defaultValue="left"
    onChange={(event) =>
      applyTextSetting("textAlign", event.target.value)
    }
    className="w-full rounded-lg border p-2"
  >
    <option value="left">Left</option>
    <option value="center">Center</option>
    <option value="right">Right</option>
  </select>

  <label className="flex items-center gap-2 text-sm">
    <input
      type="checkbox"
      onChange={(event) =>
        applyTextSetting("underline", event.target.checked)
      }
    />
    Underline
  </label>
</div>

            </div>

                        <hr />

            <div>
              <h2 className="mb-3 text-lg font-semibold">
                Shape Settings
              </h2>

              <label className="mb-1 block text-sm">
                Fill Colour
              </label>
              <input
                type="color"
                defaultValue="#60a5fa"
                onChange={(event) =>
                  applyShapeSetting("fill", event.target.value)
                }
                className="h-10 w-full"
              />

              <label className="mb-1 mt-3 block text-sm">
                Border Colour
              </label>
              <input
                type="color"
                defaultValue="#2563eb"
                onChange={(event) =>
                  applyShapeSetting("stroke", event.target.value)
                }
                className="h-10 w-full"
              />

              <label className="mb-1 mt-3 block text-sm">
                Border Thickness
              </label>
              <input
                type="number"
                min="0"
                max="20"
                defaultValue="2"
                onChange={(event) =>
                  applyShapeSetting(
                    "strokeWidth",
                    Math.max(0, Math.min(20, Number(event.target.value)))
                  )
                }
                className="w-full rounded-lg border p-2"
              />
              <div className="mt-3">
  <label className="block text-sm font-medium text-gray-700">
    Shape Opacity
  </label>

  <input
    type="range"
    min="0"
    max="100"
    defaultValue="100"
    className="mt-2 w-full"
    onChange={(e) =>
      applyShapeSetting("opacity", Number(e.target.value) / 100)
    }
  />
</div>
<div className="mt-3">
  <label className="block text-sm font-medium text-gray-700">
    Shape Rotation (Degrees)
  </label>

  <input
    type="number"
    min="0"
    max="360"
    defaultValue="0"
    className="mt-2 w-full rounded-lg border p-2"
    onChange={(e) =>
      applyShapeSetting(
        "angle",
        Math.max(0, Math.min(360, Number(e.target.value)))
      )
    }
  />
</div>
<div className="mt-3">
  <label className="block text-sm font-medium text-gray-700">
    Shape Corner Radius
  </label>

  <input
    type="range"
    min="0"
    max="50"
    defaultValue="0"
    className="mt-2 w-full"
    onChange={(e) => {
      const radius = Number(e.target.value);
      applyShapeSetting("rx", radius);
      applyShapeSetting("ry", radius);
    }}
  />
</div>

<div className="mt-3">
  <label className="block text-sm font-medium text-gray-700">
    Shape Shadow
  </label>

  <input
    type="range"
    min="0"
    max="30"
    defaultValue="0"
    className="mt-2 w-full"
    onChange={(e) =>
      applyShapeShadow(Number(e.target.value))
    }
  />
</div>
            </div>


            <hr />

            <div>
              <h2 className="mb-3 text-lg font-semibold">Layer Settings</h2>

              <div className="flex flex-wrap gap-2">
                <button onClick={bringForward} className="rounded-lg border px-3 py-2 text-sm">
                  Bring Forward
                </button>

                <button onClick={sendBackward} className="rounded-lg border px-3 py-2 text-sm">
                  Send Backward
                </button>

                <div className="mt-3 grid grid-cols-2 gap-2">
  <button
    onClick={groupSelected}
    className="rounded-lg border px-3 py-2 text-sm"
  >
    Group
  </button>

  <button
    onClick={ungroupSelected}
    className="rounded-lg border px-3 py-2 text-sm"
  >
    Ungroup
  </button>
<div className="mt-3 flex flex-col gap-2">
  <button
    type="button"
    onClick={() => flipObject("horizontal")}
    className="w-full rounded-lg border px-4 py-3 text-sm"
  >
    Flip Horizontal
  </button>

  <button
    type="button"
    onClick={() => flipObject("vertical")}
    className="w-full rounded-lg border px-4 py-3 text-sm"
  >
    Flip Vertical
  </button>
</div>

</div>

                <button
  onClick={toggleObjectLock}
  className="rounded-lg border px-3 py-2 text-sm"
>
  Lock / Unlock
</button>

<div className="mt-3 grid grid-cols-2 gap-2">
  <button onClick={() => alignObject("left")} className="rounded-lg border p-2 text-sm">
    Align Left
  </button>

  <button onClick={() => alignObject("center")} className="rounded-lg border p-2 text-sm">
    Align Centre
  </button>

  <button onClick={() => alignObject("right")} className="rounded-lg border p-2 text-sm">
    Align Right
  </button>

  <button onClick={() => alignObject("top")} className="rounded-lg border p-2 text-sm">
    Align Top
  </button>

  <button onClick={() => alignObject("middle")} className="rounded-lg border p-2 text-sm">
    Align Middle
  </button>

  <button onClick={() => alignObject("bottom")} className="rounded-lg border p-2 text-sm">
    Align Bottom
  </button>
</div>
              </div>
            </div>

            <hr />

            <div>
              <h2 className="mb-3 text-lg font-semibold">Background</h2>

              <input
                type="color"
                value={background}
                onChange={(event) => changeBackground(event.target.value)}
                className="h-10 w-full"
              />
            </div>

            <hr />

            <div>
              <h2 className="font-semibold">Editor Status</h2>
              <p className="mt-2 text-sm text-slate-600">
                {ready ? "Editor loaded successfully." : "Loading..."}
              </p>
              <p className="mt-2 text-sm text-blue-700">{message}</p>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}




