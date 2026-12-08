// Cities for the time zone search. Format: "City|Region code|zone".
// zone keys: E C M AZ P AK HI = US/Ontario/Quebec rules; AT NF = Atlantic/Newfoundland;
// MB AB SK BC YT = the Canadian provinces/territories with their own fixed clocks.
export const ZONE_TZ: Record<string, string> = {
  E: "America/New_York", C: "America/Chicago", M: "America/Denver", AZ: "America/Phoenix", P: "America/Los_Angeles",
  AK: "America/Anchorage", HI: "Pacific/Honolulu", AT: "America/Halifax", NF: "America/St_Johns",
  MB: "America/Winnipeg", AB: "America/Edmonton", SK: "America/Regina", BC: "America/Vancouver", YT: "America/Whitehorse",
};

const RAW = `
Toronto|ON|E Ottawa|ON|E Mississauga|ON|E Brampton|ON|E Hamilton|ON|E London|ON|E Kitchener|ON|E Waterloo|ON|E Windsor|ON|E Barrie|ON|E Kingston|ON|E Oshawa|ON|E Sudbury|ON|E Sault Ste. Marie|ON|E Thunder Bay|ON|E Niagara Falls|ON|E St. Catharines|ON|E Guelph|ON|E Peterborough|ON|E North Bay|ON|E Timmins|ON|E Kenora|ON|C Dryden|ON|C Fort Frances|ON|C
Montreal|QC|E Quebec City|QC|E Laval|QC|E Gatineau|QC|E Sherbrooke|QC|E Trois-Rivieres|QC|E Saguenay|QC|E Levis|QC|E Rimouski|QC|E Magdalen Islands|QC|AT
Winnipeg|MB|MB Brandon|MB|MB Steinbach|MB|MB Thompson|MB|MB
Regina|SK|SK Saskatoon|SK|SK Prince Albert|SK|SK Moose Jaw|SK|SK Lloydminster|SK|AB
Calgary|AB|AB Edmonton|AB|AB Red Deer|AB|AB Lethbridge|AB|AB Medicine Hat|AB|AB Grande Prairie|AB|AB Fort McMurray|AB|AB Airdrie|AB|AB Banff|AB|AB
Vancouver|BC|BC Surrey|BC|BC Burnaby|BC|BC Victoria|BC|BC Kelowna|BC|BC Kamloops|BC|BC Abbotsford|BC|BC Nanaimo|BC|BC Prince George|BC|BC Fort St. John|BC|BC Dawson Creek|BC|BC Cranbrook|BC|AB Golden|BC|AB Fernie|BC|AB Invermere|BC|AB
Whitehorse|YT|YT Yellowknife|NT|AB Iqaluit|NU|E Rankin Inlet|NU|C Cambridge Bay|NU|M
Halifax|NS|AT Sydney|NS|AT Truro|NS|AT Moncton|NB|AT Saint John|NB|AT Fredericton|NB|AT Charlottetown|PE|AT St. John's|NL|NF Corner Brook|NL|NF Gander|NL|NF Happy Valley-Goose Bay|NL|AT Labrador City|NL|AT
New York City|NY|E Buffalo|NY|E Rochester|NY|E Albany|NY|E Syracuse|NY|E Boston|MA|E Worcester|MA|E Springfield|MA|E Providence|RI|E Hartford|CT|E New Haven|CT|E Portland|ME|E Bangor|ME|E Manchester|NH|E Burlington|VT|E
Newark|NJ|E Jersey City|NJ|E Trenton|NJ|E Philadelphia|PA|E Pittsburgh|PA|E Harrisburg|PA|E Allentown|PA|E Erie|PA|E Wilmington|DE|E Dover|DE|E Baltimore|MD|E Annapolis|MD|E Washington|DC|E
Richmond|VA|E Virginia Beach|VA|E Norfolk|VA|E Roanoke|VA|E Charleston|WV|E Morgantown|WV|E Charlotte|NC|E Raleigh|NC|E Greensboro|NC|E Durham|NC|E Asheville|NC|E Wilmington|NC|E Columbia|SC|E Charleston|SC|E Greenville|SC|E Myrtle Beach|SC|E
Atlanta|GA|E Savannah|GA|E Augusta|GA|E Macon|GA|E Columbus|GA|E Miami|FL|E Orlando|FL|E Tampa|FL|E Jacksonville|FL|E Fort Lauderdale|FL|E West Palm Beach|FL|E Tallahassee|FL|E Fort Myers|FL|E Sarasota|FL|E Naples|FL|E Gainesville|FL|E Pensacola|FL|C Panama City|FL|C Destin|FL|C
Columbus|OH|E Cleveland|OH|E Cincinnati|OH|E Toledo|OH|E Akron|OH|E Dayton|OH|E Detroit|MI|E Grand Rapids|MI|E Lansing|MI|E Ann Arbor|MI|E Flint|MI|E Marquette|MI|E Iron Mountain|MI|C Menominee|MI|C
Indianapolis|IN|E Fort Wayne|IN|E South Bend|IN|E Bloomington|IN|E Gary|IN|C Hammond|IN|C Evansville|IN|C Louisville|KY|E Lexington|KY|E Frankfort|KY|E Bowling Green|KY|C Paducah|KY|C Owensboro|KY|C
Nashville|TN|C Memphis|TN|C Clarksville|TN|C Knoxville|TN|E Chattanooga|TN|E Johnson City|TN|E
Chicago|IL|C Springfield|IL|C Peoria|IL|C Rockford|IL|C Naperville|IL|C Milwaukee|WI|C Madison|WI|C Green Bay|WI|C Minneapolis|MN|C St. Paul|MN|C Duluth|MN|C Rochester|MN|C Des Moines|IA|C Cedar Rapids|IA|C Davenport|IA|C
St. Louis|MO|C Kansas City|MO|C Springfield|MO|C Columbia|MO|C Little Rock|AR|C Fayetteville|AR|C Fort Smith|AR|C New Orleans|LA|C Baton Rouge|LA|C Shreveport|LA|C Lafayette|LA|C Jackson|MS|C Gulfport|MS|C Birmingham|AL|C Montgomery|AL|C Mobile|AL|C Huntsville|AL|C
Houston|TX|C Dallas|TX|C Austin|TX|C San Antonio|TX|C Fort Worth|TX|C Arlington|TX|C Plano|TX|C Corpus Christi|TX|C Lubbock|TX|C Amarillo|TX|C Midland|TX|C Odessa|TX|C Waco|TX|C Laredo|TX|C McAllen|TX|C Brownsville|TX|C El Paso|TX|M
Oklahoma City|OK|C Tulsa|OK|C Norman|OK|C Wichita|KS|C Topeka|KS|C Overland Park|KS|C Kansas City|KS|C Goodland|KS|M Omaha|NE|C Lincoln|NE|C Grand Island|NE|C North Platte|NE|C Scottsbluff|NE|M
Sioux Falls|SD|C Pierre|SD|C Rapid City|SD|M Fargo|ND|C Bismarck|ND|C Grand Forks|ND|C Minot|ND|C Dickinson|ND|M Williston|ND|C
Denver|CO|M Colorado Springs|CO|M Aurora|CO|M Fort Collins|CO|M Boulder|CO|M Grand Junction|CO|M Salt Lake City|UT|M Provo|UT|M Ogden|UT|M St. George|UT|M Albuquerque|NM|M Santa Fe|NM|M Las Cruces|NM|M
Phoenix|AZ|AZ Tucson|AZ|AZ Mesa|AZ|AZ Scottsdale|AZ|AZ Flagstaff|AZ|AZ Yuma|AZ|AZ Billings|MT|M Missoula|MT|M Bozeman|MT|M Helena|MT|M Great Falls|MT|M Cheyenne|WY|M Casper|WY|M Jackson|WY|M
Boise|ID|M Idaho Falls|ID|M Pocatello|ID|M Twin Falls|ID|M Coeur d'Alene|ID|P Lewiston|ID|P
Seattle|WA|P Spokane|WA|P Tacoma|WA|P Vancouver|WA|P Bellevue|WA|P Portland|OR|P Salem|OR|P Eugene|OR|P Bend|OR|P Medford|OR|P Ontario|OR|M
Los Angeles|CA|P San Diego|CA|P San Jose|CA|P San Francisco|CA|P Sacramento|CA|P Fresno|CA|P Oakland|CA|P Bakersfield|CA|P Long Beach|CA|P Riverside|CA|P Irvine|CA|P Las Vegas|NV|P Reno|NV|P Henderson|NV|P Carson City|NV|P West Wendover|NV|M
Anchorage|AK|AK Fairbanks|AK|AK Juneau|AK|AK Honolulu|HI|HI Hilo|HI|HI Maui|HI|HI
`;

export type City = { name: string; region: string; tz: string };
export const CITIES: City[] = Array.from(RAW.matchAll(/([^|\n]+?)\|([A-Z]{2})\|([A-Z]{1,2})(?=\s|$)/g)).map((m) => ({
  name: m[1].trim(), region: m[2], tz: ZONE_TZ[m[3]],
}));
