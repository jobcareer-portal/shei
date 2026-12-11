/* =====================================================================
   SHEI — Meta Pixel configuration
   THIS IS THE ONLY FILE YOU EDIT to change the Pixel ID or tracking settings.
   ===================================================================== */
window.SHEI_TRACKING_CONFIG = {

  // >>> PUT YOUR META PIXEL ID HERE (digits only, e.g. '123456789012345') <<<
  pixelId: '1957334608579894',

  // Server-side (Conversions API) relay. Browser events are also sent to this PHP file, which forwards them to Meta.
  // Set to '' to turn the relay off. The access token and Pixel ID for the server live in config.php.
  serverEndpoint: 'track_event.php',

  enabled: true,            // master switch: false = nothing is sent anywhere
  currency: 'BDT',
  contentType: 'product',   // Meta content_type for catalog-style events

  // Turn individual events on/off
  events: {
    PageView: true,
    ViewContent: true,
    AddToCart: true,
    InitiateCheckout: true,
    Purchase: true
  },

  // Hash routes that must never be tracked (the admin panel lives at #/admin)
  excludeRoutes: ['admin'],

  // Purchase value: 'total' = products + delivery charge (what the customer pays on delivery)
  //                 'subtotal' = products only
  purchaseValue: 'total',

  // Never send events from these hosts / from file:// (so your own testing doesn't pollute data)
  disableOnHosts: ['localhost', '127.0.0.1', '[::1]'],

  // Duplicate protection windows
  dedupe: {
    addToCartMs: 400,             // identical AddToCart (same product+variant) inside this window = accidental double tap
    initiateCheckoutMinutes: 30   // same cart opened for checkout again inside this window is not counted twice
  },

  // true = log every event (sent or skipped) to the browser console as "[SheiPixel] ..."
  // Also works as a dry run when pixelId is empty or you are on localhost.
  debug: false
};