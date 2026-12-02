/* إعدادات المنصة — هذا هو الملف الوحيد الذي يُعدّل لإضافة سجل جديد.
   لإضافة سجل (مثلًا العلوم أو المهارات الفردية): انسخ سطرًا، غيّر key والاسم واللون، والصق رابط /exec لخادم السجل.
   السجل بلا رابط يظهر بطاقة «قريبًا» ولا يُتصل به. */
window.PLATFORM = {
  school: 'مدرسة صحار بن العباس للبنين (5–10)',
  title: 'منصة سجلات المدرسة',
  principalTitle: 'أستاذ المدير',
  idleMinutes: 30,           // خروج تلقائي بعد هذه الدقائق بلا نشاط
  records: [
    { key: 'en', name: 'اللغة الإنجليزية',   color: '#2463eb', url: 'https://script.google.com/macros/s/AKfycbw1teaJAIh3yTue17qDwzBPDFU_TEYdE9pS1EZDUZIN7RVJ_wDD_JGuiZ0MVOzxYM4n/exec' },
    { key: 'ar', name: 'اللغة العربية',      color: '#0e8a5f', url: 'https://script.google.com/macros/s/AKfycbzidQgsfOqkfYYhCVL5_uvUU3vhc0mRLX7bP1ABnjeKTWBzgogGmHQBa97hIxH9lp04/exec' },
    { key: 'ma', name: 'الرياضيات',          color: '#d9480f', url: 'https://script.google.com/macros/s/AKfycbzi3SdUkUJJPNZXolWqOuZL133tN62_Dt1dGZHZQm0BS0RlrBWYJnajaTKww5dCr1Tl/exec' },
    { key: 'is', name: 'التربية الإسلامية',  color: '#b8860b', url: 'https://script.google.com/macros/s/AKfycbwWk1MrsEU1uhxkQsKmm-U_lpM--o37DpJw9dYYwQCiQ6m8bmjbszz8xwnIwHSDs5eXsg/exec' },
    { key: 'so', name: 'الدراسات الاجتماعية', color: '#7c3aed', url: '' },
    // { key: 'sc', name: 'العلوم',            color: '#0891b2', url: '' },
    // { key: 'sk', name: 'المهارات الفردية',   color: '#db2777', url: '' },
  ]
};
