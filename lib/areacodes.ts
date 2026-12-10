// Phone area codes -> a city in that area, region code, and which clock it is on.
// Format per line: code|City|Region|zone[|note]. Zone keys match lib/tzcities.ts (E C M AZ P AK HI AT NF MB AB SK BC YT).
// Area codes are not exact (some span two zones), so the search tells people to confirm the city when it matters.
import { ZONE_TZ } from "./tzcities";

const RAW = `
201|Bayonne|NJ|E
202|Washington|DC|E
203|Bridgeport|CT|E
204|Winnipeg|MB|MB
205|Birmingham|AL|C
206|Seattle|WA|P
207|Portland|ME|E
208|Boise|ID|M|Southern Idaho (Boise) is Mountain, north Idaho (Coeur d'Alene) is Pacific. Ask what city they're in.
209|Lodi|CA|P
210|San Antonio|TX|C
212|New York City|NY|E
213|Los Angeles|CA|P
214|Dallas|TX|C
215|Levittown|PA|E
216|Cleveland|OH|E
217|Champaign|IL|C
218|Duluth|MN|C
219|Gary|IN|E|Northwest Indiana (Gary, Hammond) is Central, the rest of the state is Eastern.
220|Athens|OH|E
223|Lancaster|PA|E
224|Arlington Heights|IL|C
225|Baton Rouge|LA|C
226|London|ON|E
227|Silver Spring|MD|E
228|Biloxi|MS|C
229|Albany|GA|E
231|Grant|MI|E
234|Akron|OH|E
236|Vancouver|BC|BC|East Kootenay towns like Cranbrook run on Alberta time (1 hr ahead of Vancouver).
239|Cape Coral|FL|E
240|Aspen Hill|MD|E
248|Farmington Hills|MI|E
249|Sudbury|ON|E
250|Victoria|BC|BC|East Kootenay towns like Cranbrook run on Alberta time (1 hr ahead of Vancouver).
251|Mobile|AL|C
252|Elizabeth City|NC|E
253|Kent|WA|P
254|Eastland|TX|C
256|Decatur|AL|C
260|Fort Wayne|IN|E
262|Kenosha|WI|C
263|Montreal|QC|E
267|Levittown|PA|E
269|Allegan|MI|E
270|Bowling Green|KY|C|West Kentucky is Central. Louisville and east is Eastern.
272|Back Mountain|PA|E
274|Green Bay|WI|C
276|Danville|VA|E
278|ann arbor|MI|E
279|Arden-Arcade|CA|P
281|Baytown|TX|C
283|Cincinnati|OH|E
289|Hamilton|ON|E
301|Aspen Hill|MD|E
302|Dover|DE|E
303|Aurora|CO|M
304|Charleston|WV|E
305|Miami|FL|E
306|Saskatoon|SK|SK
307|Casper|WY|M
308|Kearney|NE|C|Most of Nebraska west of Grand Island is Central, but the far west (Scottsbluff) is Mountain. Ask what city they're in.
309|Bloomington|IL|C
310|Los Angeles|CA|P
312|Chicago|IL|C
313|Dearborn|MI|E
314|Florissant|MO|C
315|Syracuse|NY|E
316|Wichita|KS|C
317|Indianapolis|IN|E
318|Bossier City|LA|C
319|Cedar Rapids|IA|C
320|Alexandria|MN|C
321|Melbourne|FL|E
323|Los Angeles|CA|P
325|Abilene|TX|C
326|Dayton|OH|E
327|Jonesboro|AR|C
330|Akron|OH|E
331|Aurora|IL|C
332|Manhattan|NY|E
334|Auburn|AL|C
336|Greensboro|NC|E
337|Lafayette|LA|C
339|Lynn|MA|E
341|Oakland|CA|P
343|Ottawa|ON|E
346|Alvin|TX|C
347|Bronx|NY|E
351|Haverhill|MA|E
352|Gainesville|FL|E
354|Montreal|QC|E
360|Bellingham|WA|P
361|Corpus Christi|TX|C
364|Owensboro|KY|C
365|Hamilton|ON|E
367|Quebec City|QC|E
368|Calgary|AB|AB
369|santa rosa|CA|P
380|Columbus|OH|E
385|Ogden|UT|M
386|Daytona Beach|FL|E
401|Cranston|RI|E
402|Columbus|NE|C
403|Calgary|AB|AB
404|Atlanta|GA|E
405|Midwest City|OK|C
406|Billings|MT|M
407|Altamonte Springs|FL|E
408|Gilroy|CA|P
409|Beaumont|TX|C
410|Annapolis|MD|E
412|Pittsburgh|PA|E
413|Chicopee|MA|E
414|Milwaukee|WI|C
415|San Francisco|CA|P
416|Toronto|ON|E
417|Springfield|MO|C
418|Quebec City|QC|E
419|Toledo|OH|E
423|Chattanooga|TN|E|East Tennessee is Eastern.
424|Beverly Hills|CA|P
425|Bellevue|WA|P
428|Moncton|NB|AT
430|Longview|TX|C
431|Winnipeg|MB|MB
432|Midland|TX|C
434|Lynchburg|VA|E
435|Cedar City|UT|M
437|Toronto|ON|E
438|Montreal|QC|E
440|Cleveland|OH|E
442|Apple Valley|CA|P
443|Baltimore|MD|E
445|Philadelphia|PA|E
447|Champaign|IL|C
450|Laval|QC|E
458|Eugene|OR|P
463|Carmel|IN|E
464|Cicero|IL|C
468|Sherbrooke|QC|E
469|Carrollton|TX|C
470|Atlanta|GA|E
474|Saskatoon|SK|SK
475|Bridgeport|CT|E
478|Macon|GA|E
479|Fayetteville|AR|C
480|Chandler|AZ|AZ
484|Allentown|PA|E
501|Little Rock|AR|C
502|Louisville|KY|E
503|Beaver|OR|P
504|Kenner|LA|C
505|Albuquerque|NM|M
506|Moncton|NB|AT
507|Austin|MN|C
508|Cambridge|MA|E
509|Kennewick|WA|P
510|Alameda|CA|P
512|Austin|TX|C
513|Cincinnati|OH|E
514|Montreal|QC|E
515|Ames|IA|C
516|Freeport|NY|E
517|Charlotte|MI|E
518|Albany|NY|E
519|London|ON|E
520|Casas Adobes|AZ|AZ
530|Chico|CA|P
531|Omaha|NE|C
534|Eau Claire|WI|C
539|Bartlesville|OK|C
540|Blacksburg|VA|E
541|Bend|OR|P|Most of Oregon is Pacific, but Ontario OR is Mountain. Ask what city they're in.
548|Kitchener|ON|E
551|Bayonne|NJ|E
557|St. Louis|MO|C
559|Clovis|CA|P
561|Boca Raton|FL|E
562|Bellflower|CA|P
563|Davenport|IA|C
564|Seattle|WA|P
567|Toledo|OH|E
570|Scranton|PA|E
571|Alexandria|VA|E
573|Columbia|MO|C
574|Elkhart|IN|E
575|Alamogordo|NM|M
579|Laval|QC|E
580|Lawton|OK|C
581|Quebec City|QC|E
584|Winnipeg|MB|MB
585|Arcade|NY|E
586|Sterling Heights|MI|E
587|Calgary|AB|AB
601|Hattiesburg|MS|C
602|Phoenix|AZ|AZ
603|Dover|NH|E
604|Vancouver|BC|BC|East Kootenay towns like Cranbrook run on Alberta time (1 hr ahead of Vancouver).
605|Sioux Falls|SD|C|Eastern South Dakota is Central, Rapid City and the west is Mountain (1 hr behind). Ask what city they're in.
606|Ashland|KY|E
607|Elmira|NY|E
608|Janesville|WI|C
609|Allentown|NJ|E
610|Allentown|PA|E
612|Minneapolis|MN|C
613|Ottawa|ON|E
614|Columbus|OH|E
615|Murfreesboro|TN|C
616|Grand Rapids|MI|E
617|Boston|MA|E
618|Alton|IL|C
619|Chula Vista|CA|P
620|Dodge City|KS|C
623|Phoenix|AZ|AZ
626|Alhambra|CA|P
627|santa rosa|CA|P
628|San Francisco|CA|P
629|Brentwood|TN|C
630|Naperville|IL|C
631|Babylon|NY|E
636|St. Charles|MO|C
639|Saskatoon|SK|SK
640|Allentown|NJ|E
641|Mason City|IA|C
646|New York City|NY|E
647|Toronto|ON|E
650|Daly City|CA|P
651|St. Paul|MN|C
657|Anaheim|CA|P
659|Birmingham|AL|C
660|Marshall|MO|C
661|Earlimart|CA|P
662|Starkville|MS|C
667|Baltimore|MD|E
669|San Jose|CA|P
672|Vancouver|BC|BC|East Kootenay towns like Cranbrook run on Alberta time (1 hr ahead of Vancouver).
678|Atlanta|GA|E
679|Detroit|MI|E
680|Auburn|NY|E
681|Charleston|WV|E
682|Arlington|TX|C
683|Sudbury|ON|E
689|Orlando|FL|E
701|Bismarck|ND|C|North Dakota is Central, except the southwest corner which is Mountain.
702|Henderson|NV|P
703|Alexandria|VA|E
704|Charlotte|NC|E
705|Sudbury|ON|E
706|Athens|GA|E
707|Benicia|CA|P
708|Berwyn|IL|C
709|St. John's|NL|NF|Most of Labrador is on Atlantic time, 30 min ahead of the island. Ask what town they're in.
712|Council Bluffs|IA|C
713|Houston|TX|C
714|Anaheim|CA|P
715|Chippewa Falls|WI|C
716|Cattaraugus|NY|E
717|Lancaster|PA|E
718|Bellerose|NY|E
719|Alamosa|CO|M
720|Boulder|CO|M
724|New Castle|PA|E
725|Henderson|NV|P
726|San Antonio|TX|C
727|Clearwater|FL|E
730|Alton|IL|C
731|Jackson|TN|C
732|Brick Township|NJ|E
734|Ann Arbor|MI|E
737|Austin|TX|C
740|Athens|OH|E
742|Hamilton|ON|E
743|Greensboro|NC|E
747|Burbank|CA|P
753|Ottawa|ON|E
754|Coral Springs|FL|E
757|Chesapeake|VA|E
760|Apple Valley|CA|P
762|Athens|GA|E
763|Brooklyn Park|MN|C
765|Kokomo|IN|E
769|Hattiesburg|MS|C
770|Atlanta|GA|E
772|Port St. Lucie|FL|E
773|Chicago|IL|C
774|Brockton|MA|E
775|Carson City|NV|P
778|Vancouver|BC|BC|East Kootenay towns like Cranbrook run on Alberta time (1 hr ahead of Vancouver).
779|Joliet|IL|C
780|Edmonton|AB|AB
781|Lynn|MA|E
782|Halifax|NS|AT|782 also covers PEI, same time.
785|Abilene|KS|C
786|Hialeah|FL|E
801|Ogden|UT|M
802|Bennington|VT|E
803|Columbia|SC|E
804|Mechanicsville|VA|E
805|Camarillo|CA|P
806|Amarillo|TX|C
807|Thunder Bay|ON|E|807 also covers Kenora, Dryden and Fort Frances, which are on Central time (1 hr behind). Ask what city they're in.
808|Honolulu|HI|HI
810|Flint|MI|E
812|Bloomington|IN|E|Southwest Indiana (Evansville) is Central, the rest of the state is Eastern.
813|Tampa|FL|E
814|Erie|PA|E
815|Joliet|IL|C
816|Kansas City|MO|C
817|Arlington|TX|C
818|Agoura Hills|CA|P
819|Sherbrooke|QC|E
820|Camarillo|CA|P
825|Calgary|AB|AB
828|Asheville|NC|E
830|Medina|TX|C
831|Salinas|CA|P
832|Baytown|TX|C
838|Albany|NY|E
839|Columbia|SC|E
843|Charleston|SC|E
845|Kingston|NY|E
847|Arlington Heights|IL|C
848|Brick Township|NJ|E
850|Tallahassee|FL|E|Tallahassee and the east panhandle are Eastern, Pensacola and Panama City are Central. Ask what city they're in.
854|Charleston|SC|E
856|Camden|NJ|E
857|Boston|MA|E
858|San Diego|CA|P
859|Lexington|KY|E
860|Bristol|CT|E
862|Clifton|NJ|E
863|Lakeland|FL|E
864|Greenville|SC|E
865|Knoxville|TN|E
867|Whitehorse|YT|YT|867 covers Yukon, NWT and Nunavut. Yukon is shown. Yellowknife is on Alberta time, Iqaluit is Eastern. Ask what town they're in.
870|Jonesboro|AR|C
872|Chicago|IL|C
873|Sherbrooke|QC|E
878|Pittsburgh|PA|E
879|St. John's|NL|NF|Most of Labrador is on Atlantic time, 30 min ahead of the island. Ask what town they're in.
901|Memphis|TN|C
902|Halifax|NS|AT|902 also covers PEI, same time.
903|Longview|TX|C
904|Jacksonville|FL|E
905|Mississauga|ON|E
906|Sault Ste Marie|MI|E|Most of Michigan's Upper Peninsula is Eastern, but the Wisconsin border towns (Iron Mountain, Menominee) are Central.
907|Anchorage|AK|AK
908|Washington Township|NJ|E
909|Anaheim|CA|P
910|Fayetteville|NC|E
912|Savannah|GA|E
913|Kansas City|KS|C
914|Mount Vernon|NY|E
915|El Paso|TX|M
916|Elk Grove|CA|P
917|New York City|NY|E
918|Broken Arrow|OK|C
919|Cary|NC|E
920|Appleton|WI|C
925|Antioch|CA|P
928|Flagstaff|AZ|AZ
929|Bellerose|NY|E
930|Bloomington|IN|E
931|Clarksville|TN|C|Most of Tennessee is Central, but the east side (Knoxville) is Eastern.
934|Babylon|NY|E
936|Huntsville|TX|C
937|Dayton|OH|E
938|Huntsville|AL|C
940|Denton|TX|C
941|Sarasota|FL|E
942|Toronto|ON|E
947|Farmington Hills|MI|E
949|Costa Mesa|CA|P
951|Corona|CA|P
952|Bloomington|MN|C
954|Fort Lauderdale|FL|E
956|Laredo|TX|C
959|Hartford|CT|E
970|Durango|CO|M
971|Beaverton|OR|P
972|Carrollton|TX|C
973|Newark|NJ|E
975|Kansas City|MO|C
978|Haverhill|MA|E
979|Bryan|TX|C
980|Charlotte|NC|E
984|Raleigh|NC|E
985|Hammond|LA|C
986|Boise|ID|M
989|Alma|MI|E
`;

export type AreaCode = { code: string; city: string; region: string; tz: string; note?: string };

export const AREA_CODES: Record<string, AreaCode> = Object.fromEntries(
  RAW.trim().split("\n").map((line) => {
    const [code, city, region, z, note] = line.split("|");
    return [code, { code, city, region, tz: ZONE_TZ[z], note }];
  }),
);

/** Pulls the area code out of "613", "(613) 555-0199", "+1 613 555 0199", "1-613-555-0199". */
export function areaCodeFrom(input: string): AreaCode | null {
  const t = input.trim();
  if (!/^[+\d\s().-]+$/.test(t)) return null;
  let d = t.replace(/\D/g, "");
  if (d.length === 11 && d[0] === "1") d = d.slice(1);
  if (d.length !== 3 && d.length !== 10) return null;
  return AREA_CODES[d.slice(0, 3)] || null;
}

/** True when the text looks like a phone number or area code (all digits and phone punctuation). */
export const looksLikePhone = (input: string) => /^[+\d\s().-]+$/.test(input.trim()) && /\d{3}/.test(input);
