'use strict';

(function ($) {
  $('.remove-button').click(function() {
    $(this).closest('.alert-success').remove();
    $(this).closest('.alert-danger').remove();
  });
})(jQuery);