# 한글 글꼴

`StradaHangul.woff`는 [Noto Sans KR](https://github.com/google/fonts/tree/ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/notosanskr)에서 현재 화면에 필요한 한글 글리프만 추린 가변 글꼴입니다. 원본의 저작권과 [SIL Open Font License 1.1](../../public/licenses/OFL-NotoSansKR.txt)을 유지합니다. 이 파생 글꼴에는 별도의 패밀리 이름을 사용합니다.

화면에 새 한글 문구를 넣었다면 Python의 `fonttools`를 설치하고 위 링크의 원본 `NotoSansKR[wght].ttf`로 서브셋을 다시 만듭니다. 저장소 루트에서 다음을 실행하세요.

```sh
python tools/subset-ko-font.py '/path/to/NotoSansKR[wght].ttf'
```

Vite는 작은 WOFF 파일을 CSS에 포함합니다. Pages 하위 경로와 단일 HTML 오프라인판에서 모두 외부 폰트 요청 없이 동작합니다. 영문 글자와 숫자의 스타일은 원작과 동일합니다.
