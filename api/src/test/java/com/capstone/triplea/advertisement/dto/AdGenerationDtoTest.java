package com.capstone.triplea.advertisement.dto;

import com.capstone.triplea.advertisement.dto.AdGenerationDto.Check;
import com.capstone.triplea.advertisement.dto.AdGenerationDto.Vote;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class AdGenerationDtoTest {

    private final ObjectMapper json = new ObjectMapper();

    @Test
    void 형식이_다른_원소도_빼지_않고_자리를_유지한다() throws Exception {
        assertThat(AdGenerationDto.toVotes(json.readTree(
                "[{\"isAccepted\":true,\"reason\":\"ok\"},{\"reason\":\"판정 없음\"},{\"isAccepted\":\"yes\",\"reason\":3},\"문자열\"]")))
                .containsExactly(
                        new Vote(true, "ok", List.of()), new Vote(null, "판정 없음", List.of()),
                        new Vote(null, null, List.of()), new Vote(null, null, List.of()));
    }

    @Test
    void 배열이_아니면_빈_목록이다() throws Exception {
        assertThat(AdGenerationDto.toVotes(null)).isEmpty();
        assertThat(AdGenerationDto.toVotes(json.readTree("null"))).isEmpty();
        assertThat(AdGenerationDto.toVotes(json.readTree("{\"isAccepted\":true}"))).isEmpty();
        assertThat(AdGenerationDto.toVotes(json.readTree("[]"))).isEmpty();
    }

    @Test
    void 판정은_isAccepted라는_이름으로만_내려간다() throws Exception {
        assertThat(json.writeValueAsString(new Vote(true, "ok", List.of())))
                .isEqualTo("{\"isAccepted\":true,\"reason\":\"ok\",\"checks\":[]}");
    }

    @Test
    void 항목별_판정을_꺼내고_형식이_다른_값은_비운다() throws Exception {
        assertThat(AdGenerationDto.toVotes(json.readTree("[{\"isAccepted\":false,\"reason\":\"거절\",\"checks\":["
                + "{\"item\":\"3\",\"violated\":true,\"reason\":\"과장\",\"phrases\":[\"역대급\",3]},"
                + "{\"item\":2,\"violated\":\"no\"},\"문자열\"]}]")).get(0).checks())
                .containsExactly(
                        new Check("3", true, "과장", List.of("역대급")),
                        new Check(null, null, null, List.of()));
    }

    @Test
    void 항목별_판정이_배열이_아니면_빈_목록이다() throws Exception {
        assertThat(AdGenerationDto.toChecks(null)).isEmpty();
        assertThat(AdGenerationDto.toChecks(json.readTree("\"checks\""))).isEmpty();
    }
}
