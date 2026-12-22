import React from "react";
import { View } from "react-native";
import { IconButton, P, Row } from "./ui";

/** Bounded rendering inside the existing screen scroll container, no nested list. */
export function PagingControls({ page, pages, onChange, label }: {
  page: number; pages: number; onChange: (page: number) => void; label: string;
}) {
  if (pages <= 1) return null;
  return <View style={{ paddingVertical: 16 }}>
    <Row between>
      <IconButton name="back" light label={`${label} : page précédente`} disabled={page === 0} onPress={() => onChange(page - 1)} />
      <P small accessibilityLiveRegion="polite">{page + 1} / {pages}</P>
      <IconButton name="arrow" light label={`${label} : page suivante`} disabled={page >= pages - 1} onPress={() => onChange(page + 1)} />
    </Row>
  </View>;
}
