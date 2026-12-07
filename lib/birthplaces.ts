/**
 * 대한민국 17개 시·도의 대표 위치.
 * 좌표는 VWorld/국토지리정보원 시·도 행정경계(2023-07-29 배포본, WGS84 변환·일반화)
 * 다각형에서 산출한 내부 대표점이며, 정확한 출생 병원 위치를 의미하지 않습니다.
 * 대표점 산출은 다각형 면적 중심을 사용하고, 중심이 경계 밖인 인천은 가장 큰 연결
 * 다각형의 면적 중심을 사용했습니다. API 요청 시 네트워크 조회하지 않습니다.
 */
export interface KoreanProvince {
  /** 행정안전부 행정기관 코드(KIKcd_H, 2024-01-18 기준). */
  adminCode: string;
  name: string;
  latitude: number;
  longitude: number;
  coordinateSource: string;
  coordinateReference: "WGS84 (EPSG:4326)";
  referenceDate: "2023-07-29";
  timezone: "Asia/Seoul";
}

const VWorldBoundary = "https://www.vworld.kr/dtmk/dtmk_ntads_s002.do?svcCde=MK&dsId=30253";
const MOISCodeSource = "https://www.mois.go.kr/frt/bbs/type001/commonSelectBoardArticle.do?bbsId=BBSMSTR_000000000052&nttId=106428";
const coordinateSource = `국토지리정보원 연속수치지형도 시도 행정경계(VWorld, 2023-07-29), 가공 GeoJSON에서 면적 중심 산출; ${VWorldBoundary}; geometry: https://raw.githubusercontent.com/KnellBalm/kr-admin-geojson/main/ctprvn.geojson`;

export const KOREAN_PROVINCES: readonly KoreanProvince[] = [
  { adminCode: "1100000000", name: "서울특별시", latitude: 37.551944, longitude: 126.991830, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "2600000000", name: "부산광역시", latitude: 35.201692, longitude: 129.060660, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "2700000000", name: "대구광역시", latitude: 35.969856, longitude: 128.599377, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "2800000000", name: "인천광역시", latitude: 37.493476, longitude: 126.680898, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "2900000000", name: "광주광역시", latitude: 35.155728, longitude: 126.835457, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "3000000000", name: "대전광역시", latitude: 36.339766, longitude: 127.394070, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "3100000000", name: "울산광역시", latitude: 35.553812, longitude: 129.237954, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "3600000000", name: "세종특별자치시", latitude: 36.560712, longitude: 127.258733, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "4100000000", name: "경기도", latitude: 37.534186, longitude: 127.180670, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "5100000000", name: "강원특별자치도", latitude: 37.719111, longitude: 128.301026, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "4300000000", name: "충청북도", latitude: 36.738798, longitude: 127.831327, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "4400000000", name: "충청남도", latitude: 36.529616, longitude: 126.848584, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "5200000000", name: "전북특별자치도", latitude: 35.715811, longitude: 127.142793, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "4600000000", name: "전라남도", latitude: 34.876041, longitude: 126.901552, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "4700000000", name: "경상북도", latitude: 36.354545, longitude: 128.752184, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "4800000000", name: "경상남도", latitude: 35.324279, longitude: 128.261321, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
  { adminCode: "5000000000", name: "제주특별자치도", latitude: 33.386915, longitude: 126.553871, coordinateSource, coordinateReference: "WGS84 (EPSG:4326)", referenceDate: "2023-07-29", timezone: "Asia/Seoul" },
] as const;

export function findKoreanProvince(name: string): KoreanProvince | undefined {
  return KOREAN_PROVINCES.find((province) => province.name === name.trim());
}

export const BIRTHPLACE_DATA_SOURCES = {
  boundary: VWorldBoundary,
  currentAdministrativeNamesAndCodes: MOISCodeSource,
  geometryDerivedFrom: "https://raw.githubusercontent.com/KnellBalm/kr-admin-geojson/main/ctprvn.geojson",
  geometryReferenceDate: "2023-07-29",
  codeReferenceDate: "2024-01-18",
} as const;
