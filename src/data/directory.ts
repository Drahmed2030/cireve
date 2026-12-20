import type { L, TemplateId } from '../lib/types'

/**
 * Curated Maisons Directory — static, zero-server.
 * INTEGRITY RULES: only real, well-known luxury houses; official website only.
 * No phone numbers, no street addresses, no invented URLs. A listed city means the
 * house is well known to operate there — confirm details on the official site.
 * 'curated' = independent house listed for discovery, NOT affiliated with CIREVE.
 * 'verified' = a Sealed CIREVE Maison (a real partner, or the user's own local profile).
 */
export type City = 'Riyadh' | 'Jeddah' | 'Dubai' | 'London' | 'Paris' | 'Milan'
export type DirectoryStatus = 'curated' | 'verified'

export const CITIES: { id: City; ar: string }[] = [
  { id: 'Riyadh', ar: 'الرياض' }, { id: 'Jeddah', ar: 'جدة' }, { id: 'Dubai', ar: 'دبي' },
  { id: 'London', ar: 'لندن' }, { id: 'Paris', ar: 'باريس' }, { id: 'Milan', ar: 'ميلانو' },
]

export interface DirectoryEntry {
  id: string
  name: L
  cities: City[]
  /** null only for a user's own local profile entry */
  category: TemplateId | null
  status: DirectoryStatus
  /** official website (https). Omitted only for a local profile entry. */
  url?: string
  note: L
}

const e = (
  id: string, en: string, ar: string, category: TemplateId, cities: City[], url: string, noteEn: string, noteAr: string,
): DirectoryEntry => ({ id, name: { en, ar }, cities, category, status: 'curated', url, note: { en: noteEn, ar: noteAr } })

const ALL6: City[] = ['Riyadh', 'Jeddah', 'Dubai', 'London', 'Paris', 'Milan']
const GULF: City[] = ['Riyadh', 'Jeddah', 'Dubai']

export const DIRECTORY: DirectoryEntry[] = [
  // ── Jewelry
  e('lazurde', "L'azurde", 'لازوردي', 'jewelry', ['Riyadh', 'Jeddah', 'Dubai'], 'https://www.lazurde.com', 'Gulf gold & diamond jewelry house.', 'دار مجوهرات خليجية للذهب والألماس.'),
  e('damas', 'Damas', 'داماس', 'jewelry', ['Riyadh', 'Jeddah', 'Dubai'], 'https://www.damasjewellery.com', 'Regional fine jewelry and watches.', 'مجوهرات راقية وساعات في المنطقة.'),
  e('mouawad', 'Mouawad', 'مواد', 'jewelry', ['Riyadh', 'Jeddah', 'Dubai', 'London', 'Paris'], 'https://www.mouawad.com', 'High jewelry of exceptional stones.', 'مجوهرات راقية بأحجار استثنائية.'),
  e('cartier', 'Cartier', 'كارتييه', 'jewelry', ALL6, 'https://www.cartier.com', 'Iconic Parisian jeweler and watchmaker.', 'صائغ وصانع ساعات باريسي عريق.'),
  e('vca', 'Van Cleef & Arpels', 'فان كليف آند آربلز', 'jewelry', ['Riyadh', 'Jeddah', 'Dubai', 'London', 'Paris', 'Milan'], 'https://www.vancleefarpels.com', 'Poetic high jewelry from Place Vendôme.', 'مجوهرات راقية شاعرية من بلاس فاندوم.'),
  e('bulgari', 'Bulgari', 'بولغري', 'jewelry', ALL6, 'https://www.bulgari.com', 'Roman jewelry with bold colour and sculpture.', 'مجوهرات رومانية بألوان جريئة ونحت.'),
  e('graff', 'Graff', 'غراف', 'jewelry', ['Dubai', 'London', 'Paris'], 'https://www.graff.com', 'London house of exceptional diamonds.', 'دار لندنية للألماس الاستثنائي.'),
  e('chaumet', 'Chaumet', 'شوميه', 'jewelry', ['Dubai', 'London', 'Paris'], 'https://www.chaumet.com', 'Parisian jeweler since 1780, tiara specialist.', 'صائغ باريسي منذ 1780 متخصص في التيجان.'),
  e('boucheron', 'Boucheron', 'بوشرون', 'jewelry', ['Dubai', 'London', 'Paris'], 'https://www.boucheron.com', 'The first jeweler on Place Vendôme.', 'أول صائغ في بلاس فاندوم.'),
  e('harrywinston', 'Harry Winston', 'هاري وينستون', 'jewelry', ['Dubai', 'London', 'Paris'], 'https://www.harrywinston.com', 'The "King of Diamonds".', '«ملك الألماس».'),
  e('pomellato', 'Pomellato', 'بوميلاتو', 'jewelry', ['Dubai', 'London', 'Paris', 'Milan'], 'https://www.pomellato.com', 'Milanese contemporary jewelry.', 'مجوهرات ميلانية معاصرة.'),
  e('buccellati', 'Buccellati', 'بوتشيلاتي', 'jewelry', ['Dubai', 'London', 'Paris', 'Milan'], 'https://www.buccellati.com', 'Milanese goldsmithing with engraved lace.', 'صياغة ميلانية بنقش دانتيل.'),
  e('debeers', 'De Beers Jewellers', 'دي بيرز للمجوهرات', 'jewelry', ['Dubai', 'London'], 'https://www.debeers.com', 'Diamond jewelry from the diamond authority.', 'مجوهرات ألماس من مرجع الألماس.'),
  // ── Salon
  e('rossano', 'Rossano Ferretti Hairspa', 'روسانو فيريتي', 'salon', ['London', 'Paris', 'Milan'], 'https://www.rossanoferretti.com', 'Italian hair-spa with the signature cut.', 'سبا شعر إيطالي بقصّة مميزة.'),
  e('sisley', 'Sisley-Paris', 'سيسلي باريس', 'salon', ['Paris', 'London', 'Dubai'], 'https://www.sisley-paris.com', 'Luxury phyto-cosmetic and spa care.', 'عناية وسبا فاخر بمستحضرات نباتية.'),
  e('guerlain-spa', 'Guerlain Spa', 'سبا غيرلان', 'salon', ['Paris'], 'https://www.guerlain.com', 'Maison Guerlain beauty institute.', 'معهد جمال دار غيرلان.'),
  e('harrods-salon', 'Harrods Salon', 'صالون هارودز', 'salon', ['London'], 'https://www.harrods.com', 'Hair and beauty at Harrods.', 'شعر وجمال في هارودز.'),
  e('toniguy', 'TONI&GUY', 'توني آند غاي', 'salon', ['Riyadh', 'Jeddah', 'Dubai', 'London', 'Milan'], 'https://www.toniandguy.com', 'Global hairdressing house.', 'دار تصفيف شعر عالمية.'),
  // ── Couture
  e('eliesaab', 'Elie Saab', 'إيلي صعب', 'couture', ['Riyadh', 'Jeddah', 'Dubai', 'London', 'Paris', 'Milan'], 'https://www.eliesaab.com', 'Lebanese couture and bridal gowns.', 'أزياء راقية وفساتين عرائس لبنانية.'),
  e('zuhair', 'Zuhair Murad', 'زهير مراد', 'couture', ['Riyadh', 'Dubai', 'Paris'], 'https://www.zuhairmurad.com', 'Couture and bridal, Beirut to Paris.', 'أزياء راقية وعرائس من بيروت إلى باريس.'),
  e('pronovias', 'Pronovias', 'برونوفياس', 'couture', ['Dubai', 'London', 'Paris', 'Milan'], 'https://www.pronovias.com', 'Barcelona bridal house.', 'دار فساتين زفاف من برشلونة.'),
  e('valentino', 'Valentino', 'فالنتينو', 'couture', ['Riyadh', 'Dubai', 'London', 'Paris', 'Milan'], 'https://www.valentino.com', 'Italian couture and ready-to-wear.', 'أزياء راقية إيطالية.'),
  e('dior', 'Dior', 'ديور', 'couture', ['Riyadh', 'Jeddah', 'Dubai', 'London', 'Paris', 'Milan'], 'https://www.dior.com', 'Parisian haute couture, 30 Avenue Montaigne.', 'أزياء راقية باريسية.'),
  e('chanel', 'Chanel', 'شانيل', 'couture', ['Riyadh', 'Jeddah', 'Dubai', 'London', 'Paris', 'Milan'], 'https://www.chanel.com', 'Parisian haute couture and tweed.', 'أزياء راقية باريسية وقماش التويد.'),
  e('armani', 'Giorgio Armani', 'جورجيو أرماني', 'couture', ['Riyadh', 'Jeddah', 'Dubai', 'London', 'Paris', 'Milan'], 'https://www.armani.com', 'Milanese tailoring and Armani Privé.', 'تفصيل ميلاني وأرماني بريفيه.'),
  e('versace', 'Versace', 'فيرساتشي', 'couture', ['Riyadh', 'Dubai', 'London', 'Paris', 'Milan'], 'https://www.versace.com', 'Italian luxury fashion house.', 'دار أزياء إيطالية فاخرة.'),
  e('ramialali', 'Rami Al Ali', 'رامي العلي', 'couture', ['Dubai'], 'https://www.ramialali.com', 'Dubai-based couture and bridal.', 'أزياء راقية وعرائس من دبي.'),
  // ── Suits
  e('brioni', 'Brioni', 'بريوني', 'suits', ['Riyadh', 'Dubai', 'London', 'Paris', 'Milan'], 'https://www.brioni.com', 'Roman bespoke tailoring.', 'تفصيل روماني حسب الطلب.'),
  e('huntsman', 'Huntsman Savile Row', 'هانتسمان ساڤيل رو', 'suits', ['London'], 'https://www.huntsmansavilerow.com', 'Savile Row bespoke since 1849.', 'تفصيل ساڤيل رو منذ 1849.'),
  e('zegna', 'Ermenegildo Zegna', 'إرمينيجيلدو زيغنا', 'suits', ['Riyadh', 'Jeddah', 'Dubai', 'London', 'Paris', 'Milan'], 'https://www.zegna.com', 'Italian tailoring from fine fabrics.', 'تفصيل إيطالي من أقمشة فاخرة.'),
  e('kiton', 'Kiton', 'كيتون', 'suits', ['Dubai', 'London', 'Paris', 'Milan'], 'https://www.kiton.com', 'Neapolitan hand-tailored suits.', 'بدلات نابولية بخياطة يدوية.'),
  e('canali', 'Canali', 'كانالي', 'suits', ['Dubai', 'London', 'Milan'], 'https://www.canali.com', 'Italian menswear tailoring.', 'تفصيل إيطالي للرجال.'),
  e('gieves', 'Gieves & Hawkes', 'جيفز آند هوكس', 'suits', ['London'], 'https://www.gievesandhawkes.com', 'Savile Row No. 1 tailors.', 'خياطو ساڤيل رو رقم 1.'),
  e('henrypoole', 'Henry Poole & Co', 'هنري بول', 'suits', ['London'], 'https://www.henrypoole.com', 'Founder of Savile Row bespoke.', 'مؤسس التفصيل في ساڤيل رو.'),
  e('andersonsheppard', 'Anderson & Sheppard', 'أندرسون آند شيبرد', 'suits', ['London'], 'https://www.anderson-sheppard.com', 'Soft-shouldered Savile Row cut.', 'قصّة ساڤيل رو بكتف ناعم.'),
  e('loropiana', 'Loro Piana', 'لورو بيانا', 'suits', ['Riyadh', 'Dubai', 'London', 'Paris', 'Milan'], 'https://www.loropiana.com', 'Cashmere and rare-fibre luxury.', 'كشمير وألياف نادرة.'),
  // ── Perfume (niche & heritage)
  e('mfk', 'Maison Francis Kurkdjian', 'ميزون فرانسيس كوركدجيان', 'perfume', ['Dubai', 'London', 'Paris', 'Riyadh'], 'https://www.franciskurkdjian.com', 'Parisian niche perfumery.', 'عطور باريسية متخصصة.'),
  e('creed', 'Creed', 'كريد', 'perfume', ['Dubai', 'London', 'Paris', 'Riyadh'], 'https://www.creedfragrance.com', 'Heritage fragrance house since 1760.', 'دار عطور عريقة منذ 1760.'),
  e('penhaligons', "Penhaligon's", 'بنهاليغونز', 'perfume', ['Dubai', 'London', 'Riyadh'], 'https://www.penhaligons.com', 'British perfumers to the Court.', 'عطّارو البلاط البريطاني.'),
  e('amouage', 'Amouage', 'أمواج', 'perfume', ['Riyadh', 'Jeddah', 'Dubai', 'London', 'Paris'], 'https://www.amouage.com', 'Omani luxury fragrance house.', 'دار عطور عُمانية فاخرة.'),
  e('asq', 'Abdul Samad Al Qurashi', 'عبدالصمد القرشي', 'perfume', ['Riyadh', 'Jeddah', 'Dubai', 'London'], 'https://www.asqgrp.com', 'Saudi oud and incense heritage house.', 'دار سعودية عريقة للعود والبخور.'),
  e('arabianoud', 'Arabian Oud', 'العربية للعود', 'perfume', ['Riyadh', 'Jeddah', 'Dubai', 'London', 'Paris'], 'https://www.arabianoud.com', 'Oud and Arabian perfumery.', 'العود والعطور العربية.'),
  e('ajmal', 'Ajmal Perfumes', 'عجمل للعطور', 'perfume', ['Dubai', 'Riyadh', 'Jeddah'], 'https://www.ajmal.com', 'Gulf attar and oud house.', 'دار عطور وعود خليجية.'),
  e('swissarabian', 'Swiss Arabian', 'السويسرية العربية', 'perfume', ['Dubai', 'Riyadh', 'Jeddah'], 'https://www.swissarabian.com', 'Gulf luxury perfumes and oud.', 'عطور وعود خليجية فاخرة.'),
  e('roja', 'Roja Parfums', 'روجا بارفيومز', 'perfume', ['London', 'Dubai'], 'https://www.rojaparfums.com', 'London haute parfumerie.', 'عطور راقية من لندن.'),
  e('xerjoff', 'Xerjoff', 'زيرجوف', 'perfume', ['Milan', 'Dubai', 'London'], 'https://www.xerjoff.com', 'Italian niche perfumery.', 'عطور إيطالية متخصصة.'),
  e('acquadiparma', 'Acqua di Parma', 'أكوا دي بارما', 'perfume', ['Milan', 'Paris', 'London', 'Dubai'], 'https://www.acquadiparma.com', 'Italian fragrance since 1916.', 'عطور إيطالية منذ 1916.'),
  e('fredericmalle', 'Éditions de Parfums Frédéric Malle', 'فريدريك مال', 'perfume', ['Paris', 'London'], 'https://www.fredericmalle.com', 'Authorial niche perfumery.', 'عطور متخصصة بتوقيع العطّار.'),
  e('diptyque', 'Diptyque', 'ديبتيك', 'perfume', ['Paris', 'London', 'Dubai', 'Milan'], 'https://www.diptyqueparis.com', 'Parisian candles and perfumes.', 'شموع وعطور باريسية.'),
  e('guerlain', 'Guerlain', 'غيرلان', 'perfume', ['Paris', 'London', 'Dubai', 'Riyadh'], 'https://www.guerlain.com', 'Perfumers since 1828.', 'عطّارون منذ 1828.'),
  e('floris', 'Floris London', 'فلوريس لندن', 'perfume', ['London'], 'https://www.florislondon.com', 'Jermyn Street perfumers since 1730.', 'عطّارو جيرمين ستريت منذ 1730.'),
  // ── Limousine / Chauffeur
  e('blacklane', 'Blacklane', 'بلاك لين', 'limousine', ['Riyadh', 'Jeddah', 'Dubai', 'London', 'Paris', 'Milan'], 'https://www.blacklane.com', 'Professional chauffeur service, pre-booked.', 'خدمة سائق خاص محترف بحجز مسبق.'),
  e('sixtride', 'Sixt Ride', 'سيكست رايد', 'limousine', ['London', 'Paris', 'Milan'], 'https://www.sixt.com/ride', 'Premium chauffeur and ride booking.', 'حجز سائق خاص ورحلات فاخرة.'),
  e('careem', 'Careem', 'كريم', 'limousine', GULF, 'https://www.careem.com', 'Regional ride-hailing with premium options.', 'خدمة توصيل إقليمية بخيارات فاخرة.'),
  e('uberblack', 'Uber Black', 'أوبر بلاك', 'limousine', ['Riyadh', 'Jeddah', 'Dubai', 'London', 'Paris', 'Milan'], 'https://www.uber.com', 'Premium black-car rides.', 'رحلات سيارات فاخرة.'),
  e('addisonlee', 'Addison Lee', 'أديسون لي', 'limousine', ['London'], 'https://www.addisonlee.com', 'London executive car service.', 'خدمة سيارات تنفيذية في لندن.'),
  e('wheely', 'Wheely', 'ويلي', 'limousine', ['London'], 'https://www.wheely.com', 'London chauffeur-driven rides.', 'رحلات بسائق خاص في لندن.'),
  // ── Accessories & Watches
  e('chopard', 'Chopard', 'شوبارد', 'accessories', ALL6, 'https://www.chopard.com', 'Swiss watches and high jewelry.', 'ساعات سويسرية ومجوهرات راقية.'),
  e('patek', 'Patek Philippe', 'باتيك فيليب', 'accessories', ['Dubai', 'London', 'Paris'], 'https://www.patek.com', 'Independent Geneva watchmaker.', 'صانع ساعات مستقل من جنيف.'),
  e('piaget', 'Piaget', 'بياجيه', 'accessories', ['Riyadh', 'Jeddah', 'Dubai', 'London', 'Paris', 'Milan'], 'https://www.piaget.com', 'Ultra-thin watchmaking and jewelry.', 'ساعات فائقة النحافة ومجوهرات.'),
  e('ap', 'Audemars Piguet', 'أوديمار بيغيه', 'accessories', ['Dubai', 'London', 'Paris', 'Milan'], 'https://www.audemarspiguet.com', 'Haute horlogerie from Le Brassus.', 'ساعات راقية من لو براسوس.'),
  e('rolex', 'Rolex', 'رولكس', 'accessories', ALL6, 'https://www.rolex.com', 'Swiss watchmaker (via official retailers).', 'صانع ساعات سويسري (عبر الموزعين المعتمدين).'),
  e('hermes', 'Hermès', 'هيرمس', 'accessories', ALL6, 'https://www.hermes.com', 'Leather goods, scarves and silk.', 'منتجات جلدية وأوشحة وحرير.'),
  e('louisvuitton', 'Louis Vuitton', 'لويس فويتون', 'accessories', ALL6, 'https://www.louisvuitton.com', 'Trunks, leather goods and accessories.', 'حقائب سفر ومنتجات جلدية وإكسسوارات.'),
  e('goyard', 'Goyard', 'غويار', 'accessories', ['Dubai', 'London', 'Paris'], 'https://www.goyard.com', 'Hand-painted Parisian trunk-maker.', 'صانع حقائب باريسي برسم يدوي.'),
  e('berluti', 'Berluti', 'بيرلوتي', 'accessories', ['Dubai', 'London', 'Paris', 'Milan'], 'https://www.berluti.com', 'Parisian shoemaker and leather goods.', 'صانع أحذية ومنتجات جلدية باريسي.'),
  e('seddiqi', 'Ahmed Seddiqi & Sons', 'أحمد صديقي وأولاده', 'accessories', ['Dubai'], 'https://www.seddiqi.com', 'Regional authorized fine-watch retailer.', 'موزع معتمد للساعات الفاخرة في المنطقة.'),
]
