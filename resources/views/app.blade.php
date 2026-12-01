<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="dark">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
        <title>Attire Lounge Official | Styling House & Luxury Menswear</title>
        <meta name="description" content="Attire Lounge Official is Phnom Penh's Styling House, offering Milan-certified expert styling, curated luxury menswear collections, and personalized fashion consulting for the modern gentleman.">
        <meta name="robots" content="index, follow">
        {{-- Fonts are self-hosted from /fonts (see resources/css/app.css). --}}
        <link rel="preload" href="{{ asset('/fonts/inter-latin.woff2') }}" as="font" type="font/woff2" crossorigin>
        <link rel="preload" href="{{ asset('/fonts/playfair-latin.woff2') }}" as="font" type="font/woff2" crossorigin>
        <link rel="icon" type="image/png" href="https://bucket-production-4ca0.up.railway.app/product-assets/uploads/asset/ALO.png">
        <link href="{{ asset('/css/app.css') }}?v={{ time() }}" rel="stylesheet">
    </head>
    <body class="bg-background text-foreground antialiased" >
        <div id="app"></div>
        <script type="module" src="{{ asset('/js/app.js') }}?v={{ time() }}"></script>
    </body>
</html>