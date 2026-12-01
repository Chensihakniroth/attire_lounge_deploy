<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;

/**
 * Local demo catalogue.
 *
 * Runs the three shipped catalogue seeders, then fixes the handful of records
 * whose generated image path has no file in the assets bucket, and marks a few
 * products as new arrivals / lookbook pieces so those screens have content.
 *
 *     php artisan db:seed --class=LocalShowcaseSeeder
 *
 * Local test data only. Every image points at public bucket files; nothing is
 * uploaded or invented.
 */
class LocalShowcaseSeeder extends Seeder
{
    private const BUCKET = 'https://bucket-production-4ca0.up.railway.app/product-assets/';

    /**
     * Products whose slug does not map to a file in the bucket. The cuff pair
     * gets real cuff photography; there is no belt shoot in the bucket at all,
     * so the two belt records are kept but hidden (see WITHOUT_PHOTO).
     */
    private const IMAGE_OVERRIDES = [
        'cuff-silver' => 'uploads/collections/accessories/cuff.JPG',
        'cuff-gold' => 'uploads/collections/accessories/cuff2-HXMFw.jpg',
    ];

    private const WITHOUT_PHOTO = ['belt-brown', 'belt-black'];

    /** Mocha Mousse '25 is the current season, so it carries the new flag. */
    private const NEW_ARRIVALS = ['mm1', 'mm2', 'mm3', 'mm4', 'mm5', 'mm6', 'mm7'];

    private const LOOKBOOK = [
        'g1', 'g4', 'g7', 'hvn1', 'hvn5', 'mm1', 'mm4', 'of1', 'of3', 't2', 't6', 'street-10',
    ];

    public function run(): void
    {
        $this->call([
            CategorySeeder::class,
            CollectionSeeder::class,
            ProductsSeeder::class,
        ]);

        foreach (self::IMAGE_OVERRIDES as $slug => $path) {
            $product = Product::where('slug', $slug)->first();
            $product?->update(['images' => [self::BUCKET . $path]]);
        }

        foreach (self::WITHOUT_PHOTO as $slug) {
            Product::where('slug', $slug)->update(['is_visible' => false]);
        }

        foreach (self::NEW_ARRIVALS as $slug) {
            Product::where('slug', $slug)->update(['is_new' => true]);
        }

        foreach (self::LOOKBOOK as $slug) {
            Product::where('slug', $slug)->update(['show_in_lookbook' => true]);
        }

        $this->command?->info(sprintf(
            'Catalogue ready: %d products, %d collections, %d categories.',
            Product::count(),
            \App\Models\Collection::count(),
            \App\Models\Category::count(),
        ));
    }
}