<?php

namespace Automatio\Flarum;

use Flarum\Api\Context;
use Flarum\Api\Schema;

class ForumFields
{
    public function __invoke(): array
    {
        return [
            Schema\Boolean::make('canResearchWithAutomatio')
                ->get(fn (object $forum, Context $context) => ! $context->getActor()->isGuest() && $context->getActor()->hasPermission(DeskController::PERMISSION)),
        ];
    }
}
