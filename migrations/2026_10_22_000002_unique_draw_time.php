<?php

return [
    'up' => ['CREATE UNIQUE INDEX lottery_result_date_time_unique ON lottery_results (draw_date, draw_time)'],
    'down' => ['DROP INDEX lottery_result_date_time_unique'],
];
