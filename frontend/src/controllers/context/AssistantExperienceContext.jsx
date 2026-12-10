import { createContext, useCallback, useContext, useMemo, useReducer, useRef } from "react";
import { getSessionCheckout } from "../../services/checkoutService";
import { getProduct, getProducts } from "../../services/productsService";
import { nextReturnField, sanitizeReturnFields } from "../../services/returnDraft.js";
import { useCart } from "./CartContext";

const AssistantExperienceContext = createContext(null);
const initialState = { returnDraft: {}, returnSubmission: null, checkout: null, error: "", products: [], requestId: 0, orderSummary: null, helpCard: null, selectedColor: null, selectedProductId: null, selectedSize: null, view: "welcome" };

function transitionDispatch(dispatch, action) {
  // A document View Transition paints a top layer above the open chat.
  // Local CSS animations handle the panel without covering the conversation.
  dispatch(action);
  return Promise.resolve();
}

function experienceReducer(state, action) {
  switch (action.type) {
    case "SESSION_RESET": return { ...initialState };
    case "SEARCH_STARTED": return { ...state, error: "", requestId: action.requestId, view: "loading" };
    case "SEARCH_FINISHED": return action.requestId !== state.requestId ? state : { ...state, products: action.products, view: "results" };
    case "PRODUCT_DETAIL_SHOWN": return { ...state, products: [...state.products.filter((item) => item.id !== action.product.id), action.product], selectedColor: action.color ?? action.product.colors?.[0] ?? null, selectedProductId: action.product.id, selectedSize: action.size ?? action.product.sizes?.[0] ?? null, view: "details" };
    case "PRODUCT_SELECTED": {
      const product = state.products.find((item) => item.id === action.productId);
      return { ...state, selectedColor: product?.colors?.[0] ?? null, selectedProductId: action.productId, selectedSize: product?.sizes?.[0] ?? null, view: "details" };
    }
    case "PRODUCT_VARIANT_SELECTED": return { ...state, selectedColor: action.color ?? state.selectedColor, selectedSize: action.size ?? state.selectedSize };
    case "CART_SHOWN": return { ...state, view: "cart" };
    case "CHECKOUT_SHOWN": return { ...state, checkout: action.checkout, view: "checkout" };
    case "ORDER_SHOWN": return { ...state, orderSummary: action.order, view: "order" };
    case "RETURN_STARTED": return { ...state, returnDraft: {}, returnSubmission: null, view: "return" };
    case "RETURN_UPDATED": return state.returnSubmission ? state : { ...state, returnDraft: { ...state.returnDraft, ...action.fields }, view: "return" };
    case "RETURN_SUBMITTED": return state.returnSubmission ? state : { ...state, returnDraft: action.fields, returnSubmission: action.submission, view: "return" };
    case "HELP_SHOWN": return { ...state, helpCard: action.card, view: "help" };
    case "ERROR_SHOWN": return { ...state, error: action.message, view: "error" };
    case "WELCOME_SHOWN": return { ...state, error: "", view: "welcome" };
    default: return state;
  }
}

export function AssistantExperienceProvider({ children }) {
  const [state, dispatch] = useReducer(experienceReducer, initialState);
  const nextRequestId = useRef(0);
  const returnSubmissionRef = useRef(null);
  const { syncCart, sessionId: currentSessionId } = useCart();

  const selectProduct = useCallback((productId) => (
    transitionDispatch(dispatch, { type: "PRODUCT_SELECTED", productId })
  ), []);

  const showProducts = useCallback(async (productIds) => {
    const requestId = ++nextRequestId.current;
    await transitionDispatch(dispatch, { type: "SEARCH_STARTED", requestId });
    const products = productIds.every((item) => typeof item === "object") ? productIds : await getProducts(productIds);
    await transitionDispatch(dispatch, { type: "SEARCH_FINISHED", products, requestId });
  }, []);

  const showProductDetail = useCallback(async (productId, { color, size } = {}) => {
    const product = typeof productId === "object" ? productId : await getProduct(productId);
    const canonicalColor = color
      ? product.colors?.find((item) => item.localeCompare(color, "es", { sensitivity: "base" }) === 0)
      : undefined;
    await transitionDispatch(dispatch, { type: "PRODUCT_DETAIL_SHOWN", product, color: canonicalColor, size });
  }, []);

  const showCart = useCallback(async (sessionId) => {
    if (!currentSessionId) throw new Error("No hay un carrito activo.");
    if (sessionId && sessionId !== currentSessionId) throw new Error("El carrito no corresponde a esta sesión.");
    const cart = await syncCart(currentSessionId);
    await transitionDispatch(dispatch, { type: "CART_SHOWN" });
    return cart;
  }, [syncCart, currentSessionId]);

  const selectProductVariant = useCallback(async (productId, { color, size } = {}) => {
    let product = state.products.find((item) => item.id === productId);
    if (!product) product = await getProduct(productId);
    const canonicalColor = color
      ? product.colors?.find((item) => item.localeCompare(color, "es", { sensitivity: "base" }) === 0)
      : undefined;
    if (color && !canonicalColor) throw new Error(`Color no disponible para ${product.name}.`);
    if (state.selectedProductId !== productId) {
      await transitionDispatch(dispatch, { type: "PRODUCT_DETAIL_SHOWN", product, color: canonicalColor, size });
    } else {
      await transitionDispatch(dispatch, { type: "PRODUCT_VARIANT_SELECTED", color: canonicalColor, size });
    }
    return { product, color: canonicalColor ?? state.selectedColor };
  }, [state.products, state.selectedColor, state.selectedProductId]);

  const showCheckout = useCallback(async (checkoutId) => {
    const checkout = await getSessionCheckout(currentSessionId, checkoutId);
    await transitionDispatch(dispatch, { type: "CHECKOUT_SHOWN", checkout });
    return checkout;
  }, [currentSessionId]);

  const showOrderSummary = useCallback((order) => transitionDispatch(dispatch, { type: "ORDER_SHOWN", order }), []);
  const startReturnDraft = useCallback(() => {
    returnSubmissionRef.current = null;
    return transitionDispatch(dispatch, { type: "RETURN_STARTED" });
  }, []);
  const updateReturnDraft = useCallback((fields = {}) => transitionDispatch(dispatch, { type: "RETURN_UPDATED", fields }), []);
  const submitReturnDraft = useCallback((fields = {}) => {
    if (returnSubmissionRef.current) return returnSubmissionRef.current;
    const completed = { ...state.returnDraft, ...sanitizeReturnFields(fields) };
    const missing = nextReturnField(completed);
    if (missing) throw new Error(`Falta completar ${missing === "order_id" ? "el número de pedido" : missing === "contact" ? "el contacto" : missing === "product" ? "el producto" : "el motivo"}.`);
    const submission = { id: `DEV-${crypto.randomUUID().slice(0, 8).toUpperCase()}` };
    returnSubmissionRef.current = submission;
    dispatch({ type: "RETURN_SUBMITTED", fields: completed, submission });
    return submission;
  }, [state.returnDraft]);
  const showHelpCard = useCallback((card) => transitionDispatch(dispatch, { type: "HELP_SHOWN", card }), []);

  const showError = useCallback((message) => (
    transitionDispatch(dispatch, { type: "ERROR_SHOWN", message })
  ), []);

  const showWelcome = useCallback(() => (
    transitionDispatch(dispatch, { type: "WELCOME_SHOWN" })
  ), []);

  const resetSession = useCallback(() => {
    nextRequestId.current += 1;
    returnSubmissionRef.current = null;
    return transitionDispatch(dispatch, { type: "SESSION_RESET" });
  }, []);

  const selectedProduct = useMemo(
    () => state.products.find((product) => product.id === state.selectedProductId),
    [state.products, state.selectedProductId],
  );

  const value = useMemo(() => ({
    ...state,
    updateReturnDraft,
    startReturnDraft,
    submitReturnDraft,
    selectedProduct,
    selectProduct,
    selectProductVariant,
    showCart,
    showCheckout,
    showHelpCard,
    showError,
    showOrderSummary,
    showProductDetail,
    showProducts,
    showWelcome,
    resetSession,
  }), [updateReturnDraft, startReturnDraft, submitReturnDraft, selectProduct, selectProductVariant, selectedProduct, showCart, showCheckout, showError, showHelpCard, showOrderSummary, showProductDetail, showProducts, showWelcome, resetSession, state]);

  return <AssistantExperienceContext.Provider value={value}>{children}</AssistantExperienceContext.Provider>;
}

export function useAssistantExperience() {
  const context = useContext(AssistantExperienceContext);
  if (!context) throw new Error("useAssistantExperience debe usarse dentro de AssistantExperienceProvider.");
  return context;
}
