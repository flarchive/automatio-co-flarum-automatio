<?php

use Automatio\Flarum\DeskController;
use Automatio\Flarum\ForumFields;
use Automatio\Flarum\HideKey;
use Flarum\Api\Resource\ForumResource;
use Flarum\Extend;
use Flarum\Settings\Event\Deserializing;
use Flarum\Settings\Event\Saving;

return [
    (new Extend\Frontend('forum'))
        ->js(__DIR__.'/js/dist/forum.js')
        ->css(__DIR__.'/js/dist/forum.css'),

    (new Extend\Frontend('admin'))
        ->js(__DIR__.'/js/dist/admin.js'),

    new Extend\Locales(__DIR__.'/locale'),

    (new Extend\Routes('api'))
        ->post('/automatio/desk', 'automatio.desk', DeskController::class),

    (new Extend\ApiResource(ForumResource::class))
        ->fields(ForumFields::class),

    (new Extend\Event())
        ->listen(Deserializing::class, [HideKey::class, 'show'])
        ->listen(Saving::class, [HideKey::class, 'save']),
];
